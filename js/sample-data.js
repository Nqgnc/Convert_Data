/**
 * SAMPLE DATA FOR DEMONSTRATION & TEMPLATE DOWNLOAD
 * Bộ dữ liệu mẫu 26 cột chuẩn và mẫu tải về
 */

const SAMPLE_EXPORT_ROWS = [
    EXPORT_HEADERS,
    [
      "Khách Sạn Mường Thanh Grand Nha Trang",
      "muongthanh@example.com",
      "'0912345678",
      "Khách sạn 4 sao",
      "Đối tác tiềm năng duyên hải miền Trung",
      "07/10/2026",
      "Nguyễn Văn An",
      "x",
      "07/10/2026",
      "10/10/2026",
      "",
      "12/10/2026",
      "14/10/2026",
      "Đã đọc",
      "Chính xác",
      "x",
      "07/10/2026",
      "09/10/2026",
      "",
      "12/10/2026",
      "14/10/2026",
      "Đã đọc",
      "Chính xác",
      "Liên hệ quản lý sau 14h",
      "Số 123 Đường Trần Phú, Nha Trang, Khánh Hòa",
      "https://maps.google.com/?q=muongthanh"
    ],
    [
      "Quán Phở Thìn & Nhà Nghỉ Bến Xe",
      "phothin@example.com",
      "'0988776655",
      "Quán ăn & Nhà nghỉ",
      "Cần kiểm tra loại bỏ",
      "06/10/2026",
      "Lê Hoàng Cường",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "Quán phở dính từ khóa cảnh báo",
      "Lò Đúc, Hai Bà Trưng, Hà Nội",
      "https://maps.google.com/?q=phothin"
    ],
    [
      "Phở 24 Restaurant & Hotel",
      "pho24@example.com",
      "'0911223344",
      "Seafood restaurant",
      "Có từ khóa tiếng Anh không dấu",
      "06/10/2026",
      "Nguyễn Văn An",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "Chữ 'Pho' không dính 'Phở' nếu tìm 'Phở'",
      "Nguyễn Thiệp, Quận 1, TP. Hồ Chí Minh",
      "https://maps.google.com/?q=pho24"
    ],
    [
      "Seafood Restaurant & Bar Đà Nẵng",
      "seafood.dn@example.com",
      "'0933445566",
      "Seafood restaurant",
      "Dính CategoryName Seafood restaurant",
      "05/10/2026",
      "Trần Thị Bích",
      "x",
      "05/10/2026",
      "",
      "",
      "",
      "",
      "Đã đọc",
      "Chính xác",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "Đường Võ Nguyên Giáp, Sơn Trà, Đà Nẵng",
      "https://maps.google.com/?q=seafood"
    ],
    [
      "Khách Sạn 5-Star Grand Palace",
      "grandpalace@hotel.vn",
      "'0977889900",
      "Seafood restaurant",
      "Dính Category nhưng tên có '5-star' được BẢO VỆ",
      "04/10/2026",
      "Trần Thị Bích",
      "x",
      "04/10/2026",
      "",
      "",
      "",
      "",
      "Đã đọc",
      "Chính xác",
      "x",
      "04/10/2026",
      "",
      "",
      "",
      "",
      "Đã đọc",
      "Chính xác",
      "Dù dính Category Seafood nhưng có khiên bảo vệ 5-star",
      "Bãi Trường, Dương Tơ, TP. Phú Quốc, Kiên Giang",
      "https://maps.google.com/?q=grandpalace"
    ]
  ];


const SAMPLE_DATASET_ITEMS = [
    {
      id: 1,
      cells: [
        "Khách Sạn Mường Thanh Grand Nha Trang", "muongthanh@example.com", "'0912345678", "Khách sạn 4 sao",
        "Đối tác tiềm năng duyên hải miền Trung", "07/10/2026", "Nguyễn Văn An", "x", "07/10/2026",
        "10/10/2026", "", "12/10/2026", "14/10/2026", "Đã đọc", "Chính xác", "x", "07/10/2026",
        "09/10/2026", "", "12/10/2026", "14/10/2026", "Đã đọc", "Chính xác",
        "Liên hệ quản lý sau 14h", "Số 123 Đường Trần Phú, Nha Trang, Khánh Hòa", "https://maps.google.com/?q=muongthanh"
      ],
      isSmartProtected: false,
      isSmartWarned: false
    },
    {
      id: 2,
      cells: [
        "Quán Phở Thìn & Nhà Nghỉ Bến Xe", "phothin@example.com", "'0988776655", "Quán ăn & Nhà nghỉ",
        "Cần kiểm tra loại bỏ - Không có ngày tương tác", "", "Lê Hoàng Cường", "", "",
        "", "", "", "", "", "", "", "",
        "", "", "", "", "", "",
        "Dính từ khóa cảnh báo 'quán', 'phở' & Không có khiên bảo vệ (Sẽ bị xóa khi bấm nút Xóa cảnh báo)", "Lò Đúc, Hai Bà Trưng, Hà Nội", "https://maps.google.com/?q=phothin"
      ],
      isSmartProtected: false,
      isSmartWarned: false
    },
    {
      id: 3,
      cells: [
        "Phở 24 Restaurant & Hotel", "pho24@example.com", "'0911223344", "Seafood restaurant",
        "Có chữ Pho không dấu - Không có ngày tương tác", "", "Nguyễn Văn An", "", "",
        "", "", "", "", "", "", "", "",
        "", "", "", "", "", "",
        "Chữ 'Pho' không dính 'Phở' chuẩn tiếng Việt", "Nguyễn Thiệp, Quận 1, TP. Hồ Chí Minh", "https://maps.google.com/?q=pho24"
      ],
      isSmartProtected: false,
      isSmartWarned: false
    },
    {
      id: 4,
      cells: [
        "Seafood Restaurant & Bar Đà Nẵng", "seafood.dn@example.com", "'0933445566", "Seafood restaurant",
        "Dính Category Seafood nhưng CÓ NGÀY TƯƠNG TÁC -> Khiên bảo vệ thụ động 🛡️", "05/10/2026", "Trần Thị Bích", "x", "05/10/2026",
        "", "", "", "", "Đã đọc", "Chính xác", "", "",
        "", "", "", "", "", "",
        "Có dữ liệu tại cột Ngày tương tác -> Khiên 🛡️ tối cao bảo vệ, không thể bị xóa!", "Đường Võ Nguyên Giáp, Sơn Trà, Đà Nẵng", "https://maps.google.com/?q=seafood"
      ],
      isSmartProtected: false,
      isSmartWarned: false
    },
    {
      id: 5,
      cells: [
        "Khách Sạn 5-Star Grand Palace", "grandpalace@hotel.vn", "'0977889900", "Seafood restaurant",
        "Dính Category Seafood nhưng Tên có '5-star' ĐƯỢC BẢO VỆ", "04/10/2026", "Trần Thị Bích", "x", "04/10/2026",
        "", "", "", "", "Đã đọc", "Chính xác", "x", "04/10/2026",
        "", "", "", "", "Đã đọc", "Chính xác",
        "Được bảo vệ tối cao bởi khiên 🛡️ 5-star (Dính lọc Seafood -> Hiện 🛡️⚠️ màu Xanh+Tím)", "Bãi Trường, Dương Tơ, TP. Phú Quốc, Kiên Giang", "https://maps.google.com/?q=grandpalace"
      ],
      isSmartProtected: false,
      isSmartWarned: false,
      isSmartDual: false
    },
    {
      id: 6,
      cells: [
        "Quán Cà Phê & Resort Mường Thanh Luxury", "luxury@muongthanh.vn", "'0944556677", "Resort nghỉ dưỡng",
        "Tên có 'Quán' (cảnh báo) nhưng có 'Mường Thanh' (bảo vệ)", "03/10/2026", "Nguyễn Văn An", "x", "03/10/2026",
        "", "", "", "", "Đã đọc", "Chính xác", "x", "03/10/2026",
        "", "", "", "", "Đã đọc", "Chính xác",
        "Có từ khóa bảo vệ Mường Thanh và từ khóa cảnh báo 'quán' -> Hiện 🛡️⚠️ màu Xanh+Tím", "Bãi Cháy, TP. Hạ Long, Quảng Ninh", "https://maps.google.com/?q=muongthanhhalong"
      ],
      isSmartProtected: false,
      isSmartWarned: false,
      isSmartDual: false
    },
    {
      id: 7,
      cells: [
        "Khách Sạn Mường Thanh Grand Nha Trang (Cơ sở 2)", "muongthanh@example.com", "'0912345678", "Khách sạn 4 sao",
        "Trùng Phone & Email với #1 - Không có ngày tương tác (Sẽ bị xóa khi xóa trùng)", "", "Lê Hoàng Cường", "", "",
        "", "", "", "", "", "", "", "",
        "", "", "", "", "", "",
        "Trùng Phone & Email với dòng #1, không có khiên thụ động -> Bị xóa khi làm sạch trùng", "Đường Phạm Văn Đồng, Nha Trang, Khánh Hòa", "https://maps.google.com/?q=muongthanh2"
      ],
      isSmartProtected: false,
      isSmartWarned: false,
      isSmartDual: false
    },
    {
      id: 8,
      cells: [
        "Khách Sạn 5-Star Grand Palace", "grandpalace.chinhanh@hotel.vn", "'0911998877", "Khách sạn 5 sao",
        "Trùng Tên cơ sở với #5 nhưng CÓ NGÀY TƯƠNG TÁC -> Khiên thụ động 🛡️ BẢO TỒN NGUYÊN VẸN", "01/10/2026", "Trần Thị Bích", "x", "01/10/2026",
        "", "", "", "", "Đã đọc", "Chính xác", "x", "01/10/2026",
        "", "", "", "", "Đã đọc", "Chính xác",
        "Trùng Tên nhưng có Khiên 🛡️ tại STT -> Tuyệt đối không bị xóa khi xóa trùng!", "Bãi Khem, An Thới, TP. Phú Quốc, Kiên Giang", "https://maps.google.com/?q=grandpalace3"
      ],
      isSmartProtected: false,
      isSmartWarned: false,
      isSmartDual: false
    },
    {
      id: 9,
      cells: [
        "Homestay & Cà Phê Hoàng Hôn", "hoanghon@homestay.vn", "", "Homestay nghỉ dưỡng",
        "Chỉ có Email, không có Phone -> Thuộc Ưu tiên 3", "28/09/2026", "Nguyễn Văn An", "x", "28/09/2026",
        "", "", "", "", "Đã đọc", "Chính xác", "", "",
        "", "", "", "", "", "",
        "Cơ sở có Email nhưng không có Phone (Xếp sau Ưu tiên 2)", "Đồi Dã Chiến, Phường 11, TP. Đà Lạt, Lâm Đồng", "https://maps.google.com/?q=hoanghon"
      ],
      isSmartProtected: false,
      isSmartWarned: false,
      isSmartDual: false
    },
    {
      id: 10,
      cells: [
        "Nhà Nghỉ & Homestay Bình Dân", "", "", "Nhà nghỉ bình dân",
        "Không có Phone, không có Email, còn CategoryName -> Thuộc Ưu tiên 4", "", "Lê Hoàng Cường", "", "",
        "", "", "", "", "", "", "", "",
        "", "", "", "", "", "",
        "Không có Email & Phone, chỉ có CategoryName -> Xếp nhóm đầu Ưu tiên 4", "Ngõ 165 Cầu Giấy, Cầu Giấy, Hà Nội", "https://maps.google.com/?q=binhdan"
      ],
      isSmartProtected: false,
      isSmartWarned: false,
      isSmartDual: false
    },
    {
      id: 11,
      cells: [
        "Cơ Sở Chưa Phân Loại 99", "", "", "",
        "Không có Phone, Email và CategoryName -> Xếp cuối cùng Ưu tiên 4", "", "", "", "",
        "", "", "", "", "", "", "", "",
        "", "", "", "", "", "",
        "Thiếu cả Phone, Email và CategoryName -> Xếp ở vị trí cuối cùng", "Quốc lộ 1A, Bình Chánh, TP. Hồ Chí Minh", "https://maps.google.com/?q=coso99"
      ],
      isSmartProtected: false,
      isSmartWarned: false,
      isSmartDual: false
    }
  ];
