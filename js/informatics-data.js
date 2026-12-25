/* =========================================================
   GameOnTap — Môn Tin học Lớp 1 đến Lớp 12 (GDPT 2018)
   Tự động tích hợp vào GAMES_DATA, HOMEPAGE_TILES và Thẻ Giáo Viên
   ========================================================= */

(function () {
  const INFORMATICS_GRADES = [
    {
      gradeNum: 1,
      icon: "🖥️",
      topic: "Làm quen máy tính & Tư thế ngồi đúng",
      questions: [
        {
          question: "Bộ phận nào của máy tính giúp em nhìn thấy hình ảnh và chữ viết?",
          options: ["Màn hình", "Chuột máy tính", "Loa", "Bàn phím"],
          answer: 0,
          explain: "Màn hình hiển thị hình ảnh, chữ viết và video để em quan sát.",
        },
        {
          question: "Khi ngồi học với máy tính, tư thế nào là đúng để bảo vệ mắt và lưng?",
          options: [
            "Ngồi sát màn hình, cúi gằm lưng.",
            "Ngồi thẳng lưng, mắt cách màn hình khoảng 50–80 cm.",
            "Nằm trên bàn để gõ phím.",
            "Ngồi nghiêng một bên trong phòng tối om.",
          ],
          answer: 1,
          explain: "Ngồi thẳng lưng và giữ khoảng cách mắt phù hợp giúp bảo vệ cột sống và thị lực.",
        },
        {
          question: "Bộ phận nào giúp em gõ chữ và số vào máy tính?",
          options: ["Màn hình", "Bàn phím", "Tai nghe", "Máy in"],
          answer: 1,
          explain: "Bàn phím có các phím chữ cái và chữ số để nhập thông tin vào máy tính.",
        },
        {
          question: "Bộ phận nào giúp em di chuyển mũi tên (con trỏ) trên màn hình?",
          options: ["Chuột máy tính", "Loa", "Ổ cắm điện", "Cây máy tính"],
          answer: 0,
          explain: "Chuột máy tính dùng để điều khiển con trỏ và chọn các biểu tượng trên màn hình.",
        },
        {
          question: "Việc nào sau đây KHÔNG nên làm khi sử dụng máy tính?",
          options: [
            "Giữ tay sạch và khô trước khi chạm vào bàn phím.",
            "Đặt cốc nước đầy ngay cạnh bàn phím và ổ điện.",
            "Nghỉ giải lao cho mắt sau khoảng 20–30 phút.",
            "Nhờ người lớn giúp khi gặp sự cố về điện.",
          ],
          answer: 1,
          explain: "Nước đổ vào bàn phím hoặc ổ điện rất dễ gây hỏng máy và nguy hiểm về điện.",
        },
      ],
    },
    {
      gradeNum: 2,
      icon: "🖱️",
      topic: "Thao tác chuột, bàn phím & Vẽ cơ bản",
      questions: [
        {
          question: "Để mở nhanh một biểu tượng chương trình trên màn hình nền, em thường thực hiện thao tác nào?",
          options: [
            "Nháy đúp chuột trái (nhấn 2 lần liên tiếp).",
            "Lắc mạnh chuột qua lại.",
            "Nhấn nút nguồn máy tính.",
            "Rút dây chuột ra rồi cắm lại.",
          ],
          answer: 0,
          explain: "Nháy đúp nút trái chuột (double-click) dùng để mở tệp, thư mục hoặc phần mềm.",
        },
        {
          question: "Phím dài nhất trên bàn phím dùng để tạo khoảng trống giữa các từ là phím nào?",
          options: ["Phím Enter", "Phím cách (Spacebar)", "Phím Shift", "Phím Esc"],
          answer: 1,
          explain: "Phím cách (Spacebar) nằm ở hàng dưới cùng, dùng để gõ dấu cách giữa các từ.",
        },
        {
          question: "Phím nào dùng để xóa ký tự nằm ngay bên trái con trỏ soạn thảo?",
          options: ["Phím Enter", "Phím Backspace", "Phím Tab", "Phím Caps Lock"],
          answer: 1,
          explain: "Phím Backspace (mũi tên quay trái) xóa ký tự đứng ngay trước con trỏ.",
        },
        {
          question: "Trong phần mềm vẽ Paint, công cụ hình chiếc bút chì dùng để làm gì?",
          options: ["Tô màu nền", "Vẽ nét tự do", "Xóa hình vẽ", "Gõ chữ"],
          answer: 1,
          explain: "Công cụ Bút chì (Pencil) cho phép em vẽ các nét tự do như cầm bút trên giấy.",
        },
        {
          question: "Để xuống dòng mới khi đang gõ văn bản, em nhấn phím nào?",
          options: ["Phím Enter", "Phím Ctrl", "Phím Alt", "Phím F1"],
          answer: 0,
          explain: "Phím Enter giúp kết thúc đoạn hiện tại và chuyển con trỏ xuống dòng mới.",
        },
      ],
    },
    {
      gradeNum: 3,
      icon: "⌨️",
      topic: "4 bộ phận máy tính, Bàn phím 10 ngón & Thư mục",
      questions: [
        {
          question: "Bốn bộ phận cơ bản của một máy tính để bàn gồm:",
          options: [
            "Thân máy, màn hình, bàn phím, chuột.",
            "Màn hình, máy in, loa, tai nghe.",
            "Bàn phím, chuột, USB, máy chiếu.",
            "Loa, micro, máy ảnh, máy quét.",
          ],
          answer: 0,
          explain: "Máy tính để bàn gồm 4 thành phần cơ bản: thân máy, màn hình, bàn phím và chuột.",
        },
        {
          question: "Hai phím có gai nhỏ nổi lên trên hàng phím cơ sở giúp đặt hai ngón trỏ đúng vị trí là:",
          options: ["A và L", "F và J", "G và H", "Q và P"],
          answer: 1,
          explain: "Trên hàng phím cơ sở, hai phím F (ngón trỏ trái) và J (ngón trỏ phải) có gai định vị.",
        },
        {
          question: "Thông tin trong máy tính được lưu trữ và sắp xếp ngăn nắp theo cấu trúc nào?",
          options: [
            "Cấu trúc hình tròn",
            "Cấu trúc cây thư mục",
            "Xếp ngẫu nhiên không cần tên",
            "Chỉ lưu duy nhất 1 tệp",
          ],
          answer: 1,
          explain: "Thư mục có thể chứa các thư mục con và tệp tin, tạo thành cấu trúc cây rất dễ tìm kiếm.",
        },
        {
          question: "Khi sử dụng Internet, thông tin nào sau đây em KHÔNG nên chia sẻ công khai cho người lạ?",
          options: [
            "Tên bộ phim hoạt hình em thích",
            "Mật khẩu tài khoản, địa chỉ nhà và số điện thoại gia đình",
            "Tên môn học yêu thích",
            "Màu sắc yêu thích",
          ],
          answer: 1,
          explain: "Mật khẩu, địa chỉ nhà và số điện thoại là thông tin cá nhân quan trọng cần được giữ bí mật.",
        },
        {
          question: "Phần mềm nào sau đây thường dùng để tạo bài trình chiếu (slide)?",
          options: ["Microsoft PowerPoint", "Paint", "Calculator", "Notepad"],
          answer: 0,
          explain: "PowerPoint là phần mềm chuyên dùng để thiết kế các trang chiếu sinh động.",
        },
      ],
    },
    {
      gradeNum: 4,
      icon: "📂",
      topic: "Phần cứng – Phần mềm, Tìm kiếm & Word cơ bản",
      questions: [
        {
          question: "Nhóm nào sau đây chỉ gồm các thiết bị PHẦN CỨNG máy tính?",
          options: [
            "Chuột, bàn phím, màn hình, loa",
            "Word, Paint, PowerPoint, Scratch",
            "Windows, Chrome, Zalo, YouTube",
            "Tệp văn bản, ảnh chụp, bài hát",
          ],
          answer: 0,
          explain: "Phần cứng là những bộ phận vật lí có thể nhìn thấy và chạm tay vào được.",
        },
        {
          question: "Tổ hợp phím tắt dùng để SAO CHÉP (Copy) văn bản hoặc tệp tin đã chọn là:",
          options: ["Ctrl + X", "Ctrl + C", "Ctrl + V", "Ctrl + Z"],
          answer: 1,
          explain: "Ctrl + C là sao chép (Copy), Ctrl + V là dán (Paste), Ctrl + X là cắt (Cut).",
        },
        {
          question: "Tổ hợp phím Ctrl + V có tác dụng gì trong soạn thảo văn bản?",
          options: ["Lưu tệp", "In tài liệu", "Dán nội dung vừa sao chép/cắt", "Đóng cửa sổ"],
          answer: 2,
          explain: "Ctrl + V dùng để dán (Paste) nội dung từ bộ nhớ tạm vào vị trí con trỏ.",
        },
        {
          question: "Để tìm kiếm thông tin nhanh và chính xác trên Internet, em nên nhập gì vào ô tìm kiếm?",
          options: [
            "Một đoạn văn rất dài hàng trăm chữ",
            "Từ khóa ngắn gọn, đúng trọng tâm nội dung cần tìm",
            "Chỉ gõ 1 chữ cái bất kỳ",
            "Không cần gõ gì cả",
          ],
          answer: 1,
          explain: "Từ khóa ngắn gọn và chính xác giúp máy tìm kiếm trả về kết quả sát nhất.",
        },
        {
          question: "Trong phần mềm lập trình trực quan Scratch, nhân vật mặc định xuất hiện đầu tiên là gì?",
          options: ["Chú mèo Scratch", "Chú chó", "Con cá", "Quả bóng"],
          answer: 0,
          explain: "Biểu tượng quen thuộc và nhân vật mặc định của Scratch là chú mèo màu cam.",
        },
      ],
    },
    {
      gradeNum: 5,
      icon: "🐱",
      topic: "Tệp tin, Đạo đức số & Lập trình Scratch",
      questions: [
        {
          question: "Trong Scratch, khối lệnh 'lặp lại 10 lần' (repeat 10) thuộc nhóm cấu trúc điều khiển nào?",
          options: [
            "Cấu trúc tuần tự",
            "Cấu trúc lặp",
            "Cấu trúc rẽ nhánh",
            "Cấu trúc nhập xuất",
          ],
          answer: 1,
          explain: "Khối lệnh repeat thực hiện lặp đi lặp lại các lệnh bên trong đúng số lần đã định.",
        },
        {
          question: "Trong Scratch, cấu trúc 'Nếu <điều kiện> thì ...' (If ... then) được dùng để làm gì?",
          options: [
            "Dừng toàn bộ máy tính",
            "Kiểm tra điều kiện và chỉ thực hiện lệnh khi điều kiện đúng",
            "Tăng âm lượng loa",
            "Xóa toàn bộ nhân vật",
          ],
          answer: 1,
          explain: "Cấu trúc rẽ nhánh giúp chương trình ra quyết định dựa trên việc điều kiện đúng hay sai.",
        },
        {
          question: "Hành động nào sau đây thể hiện sự tôn trọng bản quyền khi sử dụng thông tin trên mạng?",
          options: [
            "Tự ý nhận bài viết của người khác là do mình sáng tác",
            "Ghi rõ tên tác giả và nguồn trích dẫn khi sử dụng bài viết, hình ảnh",
            "Cài đặt phần mềm bẻ khóa trái phép",
            "Tải sách lậu và phát tán khắp nơi",
          ],
          answer: 1,
          explain: "Tôn trọng bản quyền là ghi nhận công sức tác giả và trích dẫn nguồn rõ ràng.",
        },
        {
          question: "Trong tệp tin 'BaiTapToan.docx', phần '.docx' cho biết điều gì?",
          options: [
            "Dung lượng của tệp",
            "Phần mở rộng cho biết đây là tệp văn bản Word",
            "Ngày tạo tệp",
            "Tên người viết",
          ],
          answer: 1,
          explain: "Phần mở rộng (đuôi tệp) giúp hệ điều hành nhận biết loại tệp và phần mềm mở tương ứng.",
        },
        {
          question: "Trong Scratch, 'Biến' (Variable) thường được dùng để lưu trữ dữ liệu nào trong trò chơi?",
          options: [
            "Điểm số, số mạng hoặc thời gian còn lại",
            "Màu sắc của màn hình máy tính",
            "Tên của hãng sản xuất chuột",
            "Tốc độ quạt tản nhiệt",
          ],
          answer: 0,
          explain: "Biến lưu các giá trị thay đổi trong quá trình chạy chương trình như điểm số hay thời gian.",
        },
      ],
    },
    {
      gradeNum: 6,
      icon: "🌐",
      topic: "Bit/Byte, Mạng Internet, Email & Sơ đồ tư duy",
      questions: [
        {
          question: "Đơn vị nhỏ nhất dùng để biểu diễn và lưu trữ thông tin trong máy tính là gì?",
          options: ["Byte", "Bit", "Kilobyte (KB)", "Megabyte (MB)"],
          answer: 1,
          explain: "Bit (Binary Digit) chỉ nhận giá trị 0 hoặc 1, là đơn vị đo thông tin nhỏ nhất. 1 Byte = 8 bit.",
        },
        {
          question: "1 Byte bằng bao nhiêu Bit?",
          options: ["4 bit", "8 bit", "10 bit", "16 bit"],
          answer: 1,
          explain: "Theo quy ước chuẩn trong Tin học: 1 Byte = 8 bit.",
        },
        {
          question: "Cấu trúc chuẩn của một địa chỉ thư điện tử (Email) có dạng nào?",
          options: [
            "ten_dang_nhap@ten_mien",
            "www.ten_dang_nhap.com",
            "http://ten_dang_nhap",
            "ten_dang_nhap#ten_mien",
          ],
          answer: 0,
          explain: "Địa chỉ Email luôn có ký tự '@' ngăn cách giữa tên người dùng và tên miền máy chủ thư.",
        },
        {
          question: "Mật khẩu nào sau đây được đánh giá là MẠNH và an toàn nhất?",
          options: ["12345678", "ngaySinh2014", "HocSinh@2026#Vn!", "password"],
          answer: 2,
          explain: "Mật khẩu mạnh nên dài từ 8 ký tự trở lên, kết hợp chữ hoa, chữ thường, chữ số và ký tự đặc biệt.",
        },
        {
          question: "Trình duyệt web (Web Browser) nào sau đây dùng để truy cập các trang web trên Internet?",
          options: ["Google Chrome / Microsoft Edge", "Microsoft Excel", "Microsoft Word", "Unikey"],
          answer: 0,
          explain: "Chrome, Edge, Firefox, Safari là các trình duyệt web phổ biến để xem trang web.",
        },
      ],
    },
    {
      gradeNum: 7,
      icon: "📊",
      topic: "Bảng tính Excel cơ bản & Thuật toán tìm kiếm/sắp xếp",
      questions: [
        {
          question: "Trong phần mềm bảng tính Excel, mọi công thức tính toán đều phải bắt đầu bằng dấu gì?",
          options: ["Dấu cộng (+)", "Dấu bằng (=)", "Dấu hai chấm (:)", "Dấu hỏi (?)"],
          answer: 1,
          explain: "Ký tự đầu tiên của mọi công thức/hàm trong bảng tính bắt buộc là dấu '='.",
        },
        {
          question: "Trong Excel, hàm nào dùng để tính TỔNG giá trị các ô từ A1 đến A10?",
          options: ["=AVERAGE(A1:A10)", "=SUM(A1:A10)", "=MAX(A1:A10)", "=COUNT(A1:A10)"],
          answer: 1,
          explain: "SUM dùng để tính tổng; AVERAGE tính trung bình cộng; MAX tìm giá trị lớn nhất.",
        },
        {
          question: "Hàm =AVERAGE(6, 8, 10) trong bảng tính trả về kết quả bằng bao nhiêu?",
          options: ["6", "8", "10", "24"],
          answer: 1,
          explain: "AVERAGE tính trung bình cộng: (6 + 8 + 10) / 3 = 8.",
        },
        {
          question: "Thuật toán tìm kiếm nhị phân (Binary Search) chỉ áp dụng được khi danh sách dữ liệu thỏa mãn điều kiện nào?",
          options: [
            "Danh sách đã được sắp xếp theo thứ tự (tăng dần hoặc giảm dần).",
            "Danh sách phải có ít hơn 5 phần tử.",
            "Danh sách chỉ chứa chữ cái tiếng Anh.",
            "Danh sách được xếp ngẫu nhiên.",
          ],
          answer: 0,
          explain: "Tìm kiếm nhị phân chia đôi vùng tìm kiếm ở mỗi bước nên bắt buộc danh sách phải được sắp xếp trước.",
        },
        {
          question: "Giao điểm của cột C và hàng 5 trên trang tính có địa chỉ ô là gì?",
          options: ["5C", "C5", "C:5", "5-C"],
          answer: 1,
          explain: "Địa chỉ ô được viết theo quy tắc: <Tên cột><Tên hàng>, ví dụ C5.",
        },
      ],
    },
    {
      gradeNum: 8,
      icon: "🧮",
      topic: "Excel nâng cao, Địa chỉ tuyệt đối & Logic lập trình",
      questions: [
        {
          question: "Trong bảng tính Excel, địa chỉ nào sau đây là ĐỊA CHỈ TUYỆT ĐỐI (không đổi khi sao chép công thức)?",
          options: ["B2", "$B$2", "B$2", "$B2"],
          answer: 1,
          explain: "Dấu '$' đặt trước cả tên cột và tên hàng ($B$2) cố định tuyệt đối ô tính đó khi copy công thức.",
        },
        {
          question: "Để biểu diễn tỉ lệ phần trăm (%) cơ cấu các thành phần trong một tổng thể, loại biểu đồ nào phù hợp nhất?",
          options: ["Biểu đồ hình tròn (Pie Chart)", "Biểu đồ đường gấp khúc", "Biểu đồ phân tán", "Không cần biểu đồ"],
          answer: 0,
          explain: "Biểu đồ hình tròn (Pie) trực quan hóa rất tốt tỉ lệ phần trăm của từng phần so với 100%.",
        },
        {
          question: "Trong lập trình, biểu thức logic `(5 > 3) AND (2 > 4)` cho giá trị nào?",
          options: ["Đúng (True)", "Sai (False)", "5", "Không xác định"],
          answer: 1,
          explain: "Phép AND chỉ Đúng khi cả hai vế đều Đúng. Vì (2 > 4) Sai nên kết quả là Sai (False).",
        },
        {
          question: "Tính năng 'Lọc dữ liệu' (Filter) trong bảng tính giúp người dùng làm gì?",
          options: [
            "Xóa vĩnh viễn toàn bộ bảng tính",
            "Chỉ hiển thị các hàng thỏa mãn điều kiện nhất định để dễ quan sát",
            "Đổi màu phông chữ ngẫu nhiên",
            "Chuyển tệp sang định dạng nhạc MP3",
          ],
          answer: 1,
          explain: "Filter tạm ẩn những hàng không thỏa điều kiện lọc mà không làm mất dữ liệu gốc.",
        },
        {
          question: "Quá trình tìm và sửa các lỗi sai trong chương trình máy tính được gọi là gì?",
          options: ["Gỡ lỗi (Debugging)", "Định dạng (Formatting)", "Nén tệp (Zipping)", "Cài đặt (Installing)"],
          answer: 0,
          explain: "Debugging là kỹ năng quan trọng giúp lập trình viên phát hiện và khắc phục lỗi chương trình.",
        },
      ],
    },
    {
      gradeNum: 9,
      icon: "💡",
      topic: "Hàm điều kiện Excel (IF, COUNTIF, SUMIF) & Công nghệ số",
      questions: [
        {
          question: "Trong Excel, hàm nào dùng để ĐẾM số ô trong vùng thỏa mãn một điều kiện cho trước?",
          options: ["=COUNT()", "=COUNTIF()", "=SUMIF()", "=MAX()"],
          answer: 1,
          explain: "Cú pháp =COUNTIF(vùng_điều_kiện, điều_kiện) dùng để đếm các ô thỏa mãn tiêu chí.",
        },
        {
          question: "Công thức `=IF(A1>=5, \"Đạt\", \"Chưa đạt\")` sẽ trả về kết quả gì nếu ô A1 có giá trị là 7?",
          options: ["Chưa đạt", "Đạt", "7", "Lỗi công thức"],
          answer: 1,
          explain: "Vì 7 >= 5 là Đúng nên hàm IF trả về nhánh thứ nhất là \"Đạt\".",
        },
        {
          question: "Hàm `=SUMIF(B2:B10, \"Toán\", C2:C10)` có ý nghĩa gì?",
          options: [
            "Đếm số lần xuất hiện chữ Toán",
            "Tính tổng các giá trị ở cột C tương ứng với những dòng có cột B là \"Toán\"",
            "Tìm điểm cao nhất môn Toán",
            "Tính trung bình cộng toàn bảng",
          ],
          answer: 1,
          explain: "SUMIF tính tổng có điều kiện dựa trên vùng tiêu chí (B2:B10) và vùng tính tổng (C2:C10).",
        },
        {
          question: "Tính năng xác thực dữ liệu (Data Validation) trong bảng tính dùng để:",
          options: [
            "Hạn chế sai sót bằng cách quy định giá trị hợp lệ được phép nhập vào ô",
            "Tự động vẽ tranh minh họa",
            "Tăng tốc độ kết nối Wi-Fi",
            "Khóa bàn phím không cho gõ",
          ],
          answer: 0,
          explain: "Data Validation kiểm soát dữ liệu đầu vào (ví dụ điểm chỉ được từ 0 đến 10 hoặc chọn từ danh sách).",
        },
        {
          question: "Phần mềm mô phỏng (như PhET, GeoGebra) mang lại lợi ích nổi bật nào trong học tập?",
          options: [
            "Giúp trực quan hóa thí nghiệm, hiện tượng khó quan sát an toàn và tiết kiệm",
            "Thay thế hoàn toàn việc đọc sách và tư duy của học sinh",
            "Chỉ dùng để chơi game giải trí",
            "Không thể chạy trên máy tính cá nhân",
          ],
          answer: 0,
          explain: "Phần mềm mô phỏng cho phép thực hành thí nghiệm ảo an toàn, thay đổi tham số và quan sát kết quả tức thì.",
        },
      ],
    },
    {
      gradeNum: 10,
      icon: "🐍",
      topic: "Hệ nhị phân, Đồ họa Vector & Lập trình Python",
      questions: [
        {
          question: "Số nhị phân `1010₂` khi chuyển sang hệ thập phân có giá trị bằng bao nhiêu?",
          options: ["8", "10", "12", "14"],
          answer: 1,
          explain: "1010₂ = 1×2³ + 0×2² + 1×2¹ + 0×2⁰ = 8 + 0 + 2 + 0 = 10.",
        },
        {
          question: "Trong Python, câu lệnh nào dùng để định nghĩa một hàm mới?",
          options: ["function", "def", "define", "fun"],
          answer: 1,
          explain: "Python dùng từ khóa `def ten_ham(tham_so):` để khai báo hàm.",
        },
        {
          question: "Kết quả của đoạn lệnh Python `print(len([10, 20, 30, 40]))` là gì?",
          options: ["3", "4", "40", "100"],
          answer: 1,
          explain: "Hàm `len()` trả về số lượng phần tử của danh sách (list), ở đây có 4 phần tử.",
        },
        {
          question: "Ưu điểm nổi bật của ảnh đồ họa Vector (SVG, AI) so với ảnh Bitmap (PNG, JPG) là gì?",
          options: [
            "Phóng to bao nhiêu lần cũng không bị vỡ nét (răng cưa)",
            "Chụp ảnh phong cảnh tự nhiên tốt hơn máy ảnh",
            "Dung lượng luôn lớn hơn hàng trăm lần",
            "Không thể đổi màu sắc",
          ],
          answer: 0,
          explain: "Ảnh Vector được lưu bằng các phương trình toán học nên giữ sắc nét ở mọi kích thước phóng to.",
        },
        {
          question: "Trong Python, vòng lặp `for i in range(5):` sẽ lặp qua các giá trị nào của `i`?",
          options: ["1, 2, 3, 4, 5", "0, 1, 2, 3, 4", "0, 1, 2, 3, 4, 5", "1, 2, 3, 4"],
          answer: 1,
          explain: "`range(5)` sinh dãy số nguyên từ 0 đến 4 (gồm 5 phần tử, không bao gồm 5).",
        },
      ],
    },
    {
      gradeNum: 11,
      icon: "🗄️",
      topic: "Hệ điều hành, Cơ sở dữ liệu quan hệ & SQL",
      questions: [
        {
          question: "Trong Cơ sở dữ liệu quan hệ, 'Khóa chính' (Primary Key) của một bảng có đặc điểm gì?",
          options: [
            "Xác định duy nhất mỗi bản ghi và không được để trống (NULL)",
            "Có thể chứa nhiều giá trị trùng lặp tùy ý",
            "Chỉ được phép lưu kiểu ngày tháng",
            "Không liên quan đến việc tìm kiếm dữ liệu",
          ],
          answer: 0,
          explain: "Khóa chính (Primary Key) đảm bảo tính duy nhất (UNIQUE) và không rỗng (NOT NULL) cho từng bản ghi.",
        },
        {
          question: "Câu lệnh SQL nào dùng để truy vấn (lấy) dữ liệu từ bảng `HocSinh`?",
          options: [
            "GET * FROM HocSinh;",
            "SELECT * FROM HocSinh;",
            "OPEN TABLE HocSinh;",
            "READ HocSinh;",
          ],
          answer: 1,
          explain: "Trong SQL, câu lệnh `SELECT ... FROM ...` dùng để truy vấn dữ liệu từ bảng.",
        },
        {
          question: "Trong câu lệnh SQL, mệnh đề `WHERE` được dùng để làm gì?",
          options: [
            "Xóa toàn bộ cơ sở dữ liệu",
            "Chỉ định điều kiện lọc các bản ghi cần truy vấn",
            "Đặt tên mới cho bảng",
            "Sắp xếp dữ liệu theo bảng chữ cái",
          ],
          answer: 1,
          explain: "Mệnh đề `WHERE` lọc dữ liệu theo điều kiện (ví dụ: `WHERE Diem >= 8.0`).",
        },
        {
          question: "Hệ điều hành nào sau đây là hệ điều hành MÃ NGUỒN MỞ phổ biến?",
          options: ["Windows 11", "macOS", "Linux (Ubuntu)", "iOS"],
          answer: 2,
          explain: "Linux (với các bản phân phối như Ubuntu, Fedora...) là hệ điều hành mã nguồn mở miễn phí nổi tiếng.",
        },
        {
          question: "Khóa ngoại (Foreign Key) trong CSDL quan hệ có vai trò chính là gì?",
          options: [
            "Tạo liên kết tham chiếu giữa hai bảng dữ liệu với nhau",
            "Mã hóa mật khẩu người dùng",
            "Tăng dung lượng ổ cứng",
            "Thay đổi giao diện màn hình",
          ],
          answer: 0,
          explain: "Khóa ngoại tham chiếu tới khóa chính của bảng khác để đảm bảo toàn vẹn liên kết dữ liệu.",
        },
      ],
    },
    {
      gradeNum: 12,
      icon: "🤖",
      topic: "Trí tuệ nhân tạo (AI), Mạng TCP/IP & Thiết kế Web HTML/CSS",
      questions: [
        {
          question: "Trong thiết kế Web với HTML, thẻ nào dùng để tạo một siêu liên kết (hyperlink)?",
          options: ["<link>", "<a>", "<href>", "<url>"],
          answer: 1,
          explain: "Thẻ `<a href=\"...\">Nội dung</a>` dùng để tạo liên kết chuyển sang trang hoặc vị trí khác.",
        },
        {
          question: "Trong HTML, thẻ nào dùng để chèn một hình ảnh vào trang web?",
          options: ["<image>", "<pic>", "<img>", "<src>"],
          answer: 2,
          explain: "Thẻ `<img src=\"duong_dan\" alt=\"mo_ta\">` dùng để hiển thị hình ảnh trên trang web.",
        },
        {
          question: "Trong CSS, ký hiệu nào đứng trước tên một bộ chọn lớp (Class Selector)?",
          options: ["Dấu thăng (#)", "Dấu chấm (.)", "Dấu sao (*)", "Dấu @"],
          answer: 1,
          explain: "Trong CSS, `.ten-class` chọn theo class, còn `#ten-id` chọn theo id duy nhất.",
        },
        {
          question: "Thiết bị mạng nào có chức năng định tuyến (chọn đường đi) cho các gói tin giữa các mạng khác nhau (như kết nối LAN ra Internet)?",
          options: ["Router (Bộ định tuyến)", "Hub", "Cáp HDMI", "USB Flash"],
          answer: 0,
          explain: "Router hoạt động ở tầng mạng (IP), chịu trách nhiệm định tuyến gói tin giữa các mạng khác nhau.",
        },
        {
          question: "Trí tuệ nhân tạo (AI) tạo sinh (Generative AI) có khả năng nổi bật nào sau đây?",
          options: [
            "Chỉ cộng trừ số nguyên như máy tính bỏ túi",
            "Tạo mới nội dung văn bản, hình ảnh, mã nguồn hoặc âm thanh từ yêu cầu ngôn ngữ tự nhiên",
            "Tự sửa chữa phần cứng bị vỡ vật lí",
            "Hoạt động không cần bất kỳ dữ liệu huấn luyện nào",
          ],
          answer: 1,
          explain: "Generative AI học từ dữ liệu lớn để sáng tạo nội dung mới (văn bản, ảnh, code, âm thanh...) theo prompt.",
        },
      ],
    },
  ];

  // 1. Add individual Tin học Lớp 1 -> Lớp 12 entries to window.GAMES_DATA
  INFORMATICS_GRADES.forEach((gr) => {
    const id = `tin${gr.gradeNum}`;
    const items = gr.questions.map((q, idx) => ({
      part: "part1",
      partLabel: `Tin học Lớp ${gr.gradeNum} • Câu ${idx + 1}/${gr.questions.length}`,
      type: "mcq",
      question: q.question,
      options: q.options,
      answer: q.answer,
      explain: q.explain,
    }));

    window.GAMES_DATA.push({
      id,
      isInformatics: true,
      gradeNum: gr.gradeNum,
      title: `Tin Học Lớp ${gr.gradeNum}`,
      subject: `Tin học ${gr.gradeNum}`,
      grade: `Lớp ${gr.gradeNum}`,
      icons: [gr.icon, "💻", "✨"],
      subjectColor: { bg: "#e0f2fe", text: "#0369a1" },
      gradient: "linear-gradient(90deg, #0284c7 0%, #6366f1 55%, #8b5cf6 100%)",
      btnGradient: "linear-gradient(90deg, #0ea5e9 0%, #6366f1 55%, #7c3aed 100%)",
      btnShadow: "#1d4ed8",
      subtitle: `Ôn tập kiến thức Tin học Lớp ${gr.gradeNum} (${gr.topic}) chuẩn chương trình GDPT 2018! 💻`,
      infoTitle: `📋 Nội dung Tin học Lớp ${gr.gradeNum}:`,
      infoBullets: [
        { icon: "🔹", html: `<strong>Chủ đề trọng tâm:</strong> ${gr.topic}.` },
        { icon: "🔹", html: `<strong>Số lượng:</strong> ${items.length} câu hỏi trắc nghiệm A, B, C, D kèm giải thích chi tiết.` },
        { icon: "🎯", html: `<strong>Điểm tối đa:</strong> ${(items.length * 2).toFixed(1)} điểm (+2.0 điểm / câu đúng).` },
      ],
      pointsPerCorrect: 2.0,
      maxScore: items.length * 2.0,
      modes: [{ id: "all", label: `💻 BẮT ĐẦU TIN HỌC LỚP ${gr.gradeNum}!`, isPrimary: true }],
      items,
    });
  });

  // 2. Add combined "Đấu Trường Tin Học (Lớp 1 – 12)" Hub Game with grade modes
  const allTinItems = [];
  INFORMATICS_GRADES.forEach((gr) => {
    gr.questions.forEach((q, idx) => {
      allTinItems.push({
        part: `lop${gr.gradeNum}`,
        partLabel: `Tin học Lớp ${gr.gradeNum} • Câu ${idx + 1}/${gr.questions.length}`,
        type: "mcq",
        question: q.question,
        options: q.options,
        answer: q.answer,
        explain: q.explain,
      });
    });
  });

  const tinModes = [
    { id: "all", label: "💻 CHƠI TỔNG HỢP (LỚP 1 – 12)", isPrimary: true },
    ...INFORMATICS_GRADES.map((gr, idx) => ({
      id: `lop${gr.gradeNum}`,
      label: `Lớp ${gr.gradeNum}`,
      pillClass: ["blue", "mint", "peach", "pink"][idx % 4],
    })),
  ];

  window.GAMES_DATA.push({
    id: "tin_all",
    isInformaticsHub: true,
    title: "Đấu Trường Tin Học 1–12",
    subject: "Tin học 1–12",
    grade: "Lớp 1–12",
    icons: ["💻", "🤖", "🐍"],
    subjectColor: { bg: "#e0f2fe", text: "#0369a1" },
    gradient: "linear-gradient(90deg, #0284c7 0%, #6366f1 50%, #ec4899 100%)",
    btnGradient: "linear-gradient(90deg, #0ea5e9 0%, #6366f1 55%, #8b5cf6 100%)",
    btnShadow: "#1e40af",
    subtitle:
      "Hệ thống câu hỏi Tin học đầy đủ từ Lớp 1 đến Lớp 12 (Tiểu học, THCS, THPT — Scratch, Excel, Python, SQL, HTML/CSS, AI)! 💻",
    infoTitle: "📋 Chọn lớp để ôn tập ngay:",
    infoBullets: [
      { icon: "🔹", html: "<strong>Tiểu học (Lớp 1–5):</strong> Làm quen máy tính, chuột/bàn phím, Word, PowerPoint, Scratch." },
      { icon: "🔹", html: "<strong>THCS (Lớp 6–9):</strong> Bit/Byte, Internet, Excel (SUM, AVERAGE, IF, COUNTIF), Thuật toán." },
      { icon: "🔹", html: "<strong>THPT (Lớp 10–12):</strong> Hệ nhị phân, Python, CSDL & SQL, HTML/CSS, Mạng TCP/IP & AI." },
    ],
    pointsPerCorrect: 1.0,
    maxScore: allTinItems.length,
    modes: tinModes,
    items: allTinItems,
  });

  // 3. Add Tin học tile right into HOMEPAGE_TILES
  if (Array.isArray(window.HOMEPAGE_TILES)) {
    // Insert the Tin học 1-12 tile right after GDCD 9 so it's front and center!
    const gdcdIdx = window.HOMEPAGE_TILES.findIndex((t) => t.id === "tile-gdcd9");
    const tinTile = {
      id: "tile-tin-all",
      category: "Ôn tập môn học",
      title: "Tin Học (Lớp 1 – 12)",
      icon: "💻",
      iconBg: "linear-gradient(135deg, #0284c7 0%, #6366f1 100%)",
      desc: "Đầy đủ 12 khối lớp (60 câu): từ làm quen máy tính, Scratch, Excel đến Python, SQL, HTML/CSS và AI!",
      scoreGameId: "tin_all",
      action: { type: "intro", gameId: "tin_all" },
    };

    if (gdcdIdx >= 0) {
      window.HOMEPAGE_TILES.splice(gdcdIdx + 1, 0, tinTile);
    } else {
      window.HOMEPAGE_TILES.push(tinTile);
    }
  }

  // 4. Add key Informatics flashcards to FLASHCARDS_DATA
  if (Array.isArray(window.FLASHCARDS_DATA)) {
    window.FLASHCARDS_DATA.push(
      { tag: "Tin học 3", front: "2 phím có gai trên hàng phím cơ sở?", back: "Phím F (ngón trỏ trái) và phím J (ngón trỏ phải)." },
      { tag: "Tin học 6", front: "1 Byte bằng bao nhiêu Bit?", back: "1 Byte = 8 bit (Bit là đơn vị đo thông tin nhỏ nhất: 0 hoặc 1)." },
      { tag: "Tin học 8", front: "Địa chỉ tuyệt đối trong Excel viết thế nào?", back: "Dùng dấu $ trước cả cột và hàng, ví dụ: $A$1 (không thay đổi khi copy công thức)." },
      { tag: "Tin học 10", front: "Từ khóa định nghĩa hàm trong Python?", back: "def ten_ham(tham_so):" },
      { tag: "Tin học 11", front: "Câu lệnh SQL truy vấn dữ liệu cơ bản?", back: "SELECT * FROM TenBang WHERE DieuKien;" },
      { tag: "Tin học 12", front: "Thẻ HTML tạo liên kết và chèn ảnh?", back: "Liên kết: <a href=\"...\">...</a>\nChèn ảnh: <img src=\"...\" alt=\"...\">" }
    );
  }
})();
