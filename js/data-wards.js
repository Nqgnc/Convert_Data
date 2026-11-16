/**
 * DANH MỤC 34 TỈNH THÀNH & PHƯỜNG XÃ CHUẨN HÓA (SAU SÁP NHẬP ĐVHC 2023-2025)
 * Dùng để trích xuất Phường/Xã và Tỉnh/Thành từ cột Address cho tab Nhà hàng (28 cột).
 */
const VIETNAM_WARDS_34_DATA = {
  "Đà Nẵng": {
    "aliases": [
      "đà nẵng",
      "da nang",
      "tp đà nẵng",
      "tp da nang",
      "tp. đà nẵng",
      "thành phố đà nẵng"
    ],
    "districts": {
      "Hải Châu": [
        {
          "full_name": "Phường Hải Châu",
          "short_name": "Hải Châu",
          "type": "Phường",
          "aliases": [
            "hải châu",
            "hai chau",
            "p. hải châu",
            "phường hải châu"
          ]
        },
        {
          "full_name": "Phường Hải Châu 1",
          "short_name": "Hải Châu 1",
          "type": "Phường",
          "aliases": [
            "hải châu 1",
            "hai chau 1",
            "p. hải châu 1",
            "phường hải châu 1"
          ]
        },
        {
          "full_name": "Phường Hải Châu 2",
          "short_name": "Hải Châu 2",
          "type": "Phường",
          "aliases": [
            "hải châu 2",
            "hai chau 2",
            "p. hải châu 2",
            "phường hải châu 2"
          ]
        },
        {
          "full_name": "Phường Thạch Thang",
          "short_name": "Thạch Thang",
          "type": "Phường",
          "aliases": [
            "thạch thang",
            "thach thang",
            "p. thạch thang",
            "phường thạch thang"
          ]
        },
        {
          "full_name": "Phường Thanh Bình",
          "short_name": "Thanh Bình",
          "type": "Phường",
          "aliases": [
            "thanh bình",
            "thanh binh",
            "p. thanh bình",
            "phường thanh bình"
          ]
        },
        {
          "full_name": "Phường Thuận Phước",
          "short_name": "Thuận Phước",
          "type": "Phường",
          "aliases": [
            "thuận phước",
            "thuan phuoc",
            "p. thuận phước",
            "phường thuận phước"
          ]
        },
        {
          "full_name": "Phường Hòa Cường Bắc",
          "short_name": "Hòa Cường Bắc",
          "type": "Phường",
          "aliases": [
            "hòa cường bắc",
            "hoa cuong bac",
            "p. hòa cường bắc"
          ]
        },
        {
          "full_name": "Phường Hòa Cường Nam",
          "short_name": "Hòa Cường Nam",
          "type": "Phường",
          "aliases": [
            "hòa cường nam",
            "hoa cuong nam",
            "p. hòa cường nam"
          ]
        },
        {
          "full_name": "Phường Hòa Thuận Đông",
          "short_name": "Hòa Thuận Đông",
          "type": "Phường",
          "aliases": [
            "hòa thuận đông",
            "hoa thuan dong"
          ]
        },
        {
          "full_name": "Phường Hòa Thuận Tây",
          "short_name": "Hòa Thuận Tây",
          "type": "Phường",
          "aliases": [
            "hòa thuận tây",
            "hoa thuan tay"
          ]
        },
        {
          "full_name": "Phường Nam Dương",
          "short_name": "Nam Dương",
          "type": "Phường",
          "aliases": [
            "nam dương",
            "nam duong",
            "p. nam dương"
          ]
        },
        {
          "full_name": "Phường Phước Ninh",
          "short_name": "Phước Ninh",
          "type": "Phường",
          "aliases": [
            "phước ninh",
            "phuoc ninh",
            "p. phước ninh"
          ]
        },
        {
          "full_name": "Phường Bình Thuận",
          "short_name": "Bình Thuận",
          "type": "Phường",
          "aliases": [
            "bình thuận",
            "binh thuan",
            "p. bình thuận"
          ]
        },
        {
          "full_name": "Phường Bình Hiên",
          "short_name": "Bình Hiên",
          "type": "Phường",
          "aliases": [
            "bình hiên",
            "binh hien",
            "p. bình hiên"
          ]
        }
      ],
      "Sơn Trà": [
        {
          "full_name": "Phường An Hải Bắc",
          "short_name": "An Hải Bắc",
          "type": "Phường",
          "aliases": [
            "an hải bắc",
            "an hai bac"
          ]
        },
        {
          "full_name": "Phường An Hải Đông",
          "short_name": "An Hải Đông",
          "type": "Phường",
          "aliases": [
            "an hải đông",
            "an hai dong"
          ]
        },
        {
          "full_name": "Phường An Hải Tây",
          "short_name": "An Hải Tây",
          "type": "Phường",
          "aliases": [
            "an hải tây",
            "an hai tay"
          ]
        },
        {
          "full_name": "Phường Mân Thái",
          "short_name": "Mân Thái",
          "type": "Phường",
          "aliases": [
            "mân thái",
            "man thai"
          ]
        },
        {
          "full_name": "Phường Nại Hiên Đông",
          "short_name": "Nại Hiên Đông",
          "type": "Phường",
          "aliases": [
            "nại hiên đông",
            "nai hien dong"
          ]
        },
        {
          "full_name": "Phường Phước Mỹ",
          "short_name": "Phước Mỹ",
          "type": "Phường",
          "aliases": [
            "phước mỹ",
            "phuoc my"
          ]
        },
        {
          "full_name": "Phường Thọ Quang",
          "short_name": "Thọ Quang",
          "type": "Phường",
          "aliases": [
            "thọ quang",
            "tho quang"
          ]
        }
      ],
      "Ngũ Hành Sơn": [
        {
          "full_name": "Phường Mỹ An",
          "short_name": "Mỹ An",
          "type": "Phường",
          "aliases": [
            "mỹ an",
            "my an"
          ]
        },
        {
          "full_name": "Phường Khuê Mỹ",
          "short_name": "Khuê Mỹ",
          "type": "Phường",
          "aliases": [
            "khuê mỹ",
            "khue my"
          ]
        },
        {
          "full_name": "Phường Hòa Quý",
          "short_name": "Hòa Quý",
          "type": "Phường",
          "aliases": [
            "hòa quý",
            "hoa quy"
          ]
        },
        {
          "full_name": "Phường Hòa Hải",
          "short_name": "Hòa Hải",
          "type": "Phường",
          "aliases": [
            "hòa hải",
            "hoa hai"
          ]
        }
      ],
      "Thanh Khê": [
        {
          "full_name": "Phường Vĩnh Trung",
          "short_name": "Vĩnh Trung",
          "type": "Phường",
          "aliases": [
            "vĩnh trung",
            "vinh trung"
          ]
        },
        {
          "full_name": "Phường Tân Chính",
          "short_name": "Tân Chính",
          "type": "Phường",
          "aliases": [
            "tân chính",
            "tan chinh"
          ]
        },
        {
          "full_name": "Phường Thạc Gián",
          "short_name": "Thạc Gián",
          "type": "Phường",
          "aliases": [
            "thạc gián",
            "thac gian"
          ]
        },
        {
          "full_name": "Phường Chính Gián",
          "short_name": "Chính Gián",
          "type": "Phường",
          "aliases": [
            "chính gián",
            "chinh gian"
          ]
        },
        {
          "full_name": "Phường Tam Thuận",
          "short_name": "Tam Thuận",
          "type": "Phường",
          "aliases": [
            "tam thuận",
            "tam thuan"
          ]
        },
        {
          "full_name": "Phường Xuân Hà",
          "short_name": "Xuân Hà",
          "type": "Phường",
          "aliases": [
            "xuân hà",
            "xuan ha"
          ]
        },
        {
          "full_name": "Phường An Khê",
          "short_name": "An Khê",
          "type": "Phường",
          "aliases": [
            "an khê",
            "an khe"
          ]
        },
        {
          "full_name": "Phường Hòa Khê",
          "short_name": "Hòa Khê",
          "type": "Phường",
          "aliases": [
            "hòa khê",
            "hoa khe"
          ]
        },
        {
          "full_name": "Phường Thanh Khê Đông",
          "short_name": "Thanh Khê Đông",
          "type": "Phường",
          "aliases": [
            "thanh khê đông",
            "thanh khe dong"
          ]
        },
        {
          "full_name": "Phường Thanh Khê Tây",
          "short_name": "Thanh Khê Tây",
          "type": "Phường",
          "aliases": [
            "thanh khê tây",
            "thanh khe tay"
          ]
        }
      ],
      "Liên Chiểu": [
        {
          "full_name": "Phường Hòa Minh",
          "short_name": "Hòa Minh",
          "type": "Phường",
          "aliases": [
            "hòa minh",
            "hoa minh"
          ]
        },
        {
          "full_name": "Phường Hòa Khánh Bắc",
          "short_name": "Hòa Khánh Bắc",
          "type": "Phường",
          "aliases": [
            "hòa khánh bắc",
            "hoa khanh bac"
          ]
        },
        {
          "full_name": "Phường Hòa Khánh Nam",
          "short_name": "Hòa Khánh Nam",
          "type": "Phường",
          "aliases": [
            "hòa khánh nam",
            "hoa khanh nam"
          ]
        },
        {
          "full_name": "Phường Hòa Hiệp Bắc",
          "short_name": "Hòa Hiệp Bắc",
          "type": "Phường",
          "aliases": [
            "hòa hiệp bắc",
            "hoa hiep bac"
          ]
        },
        {
          "full_name": "Phường Hòa Hiệp Nam",
          "short_name": "Hòa Hiệp Nam",
          "type": "Phường",
          "aliases": [
            "hòa hiệp nam",
            "hoa hiep nam"
          ]
        }
      ],
      "Cẩm Lệ": [
        {
          "full_name": "Phường Khuê Trung",
          "short_name": "Khuê Trung",
          "type": "Phường",
          "aliases": [
            "khuê trung",
            "khue trung"
          ]
        },
        {
          "full_name": "Phường Hòa Phát",
          "short_name": "Hòa Phát",
          "type": "Phường",
          "aliases": [
            "hòa phát",
            "hoa phat"
          ]
        },
        {
          "full_name": "Phường Hòa An",
          "short_name": "Hòa An",
          "type": "Phường",
          "aliases": [
            "hòa an",
            "hoa an"
          ]
        },
        {
          "full_name": "Phường Hòa Thọ Đông",
          "short_name": "Hòa Thọ Đông",
          "type": "Phường",
          "aliases": [
            "hòa thọ đông",
            "hoa tho dong"
          ]
        },
        {
          "full_name": "Phường Hòa Thọ Tây",
          "short_name": "Hòa Thọ Tây",
          "type": "Phường",
          "aliases": [
            "hòa thọ tây",
            "hoa tho tay"
          ]
        },
        {
          "full_name": "Phường Hòa Xuân",
          "short_name": "Hòa Xuân",
          "type": "Phường",
          "aliases": [
            "hòa xuân",
            "hoa xuan"
          ]
        }
      ]
    },
    "merged_mapping": {
      "Hải Châu": "Phường Hải Châu",
      "Phường Hải Châu 1": "Phường Hải Châu 1",
      "Phường Hải Châu 2": "Phường Hải Châu 2"
    }
  },
  "Hà Nội": {
    "aliases": [
      "hà nội",
      "ha noi",
      "tp hà nội",
      "tp ha noi",
      "tp. hà nội",
      "thủ đô hà nội"
    ],
    "districts": {
      "Đống Đa": [
        {
          "full_name": "Phường Hàng Bột",
          "short_name": "Hàng Bột",
          "type": "Phường",
          "aliases": [
            "hàng bột",
            "hang bot",
            "p. hàng bột"
          ]
        },
        {
          "full_name": "Phường Cát Linh",
          "short_name": "Cát Linh",
          "type": "Phường",
          "aliases": [
            "cát linh",
            "cat linh",
            "p. cát linh"
          ]
        },
        {
          "full_name": "Phường Khâm Thiên",
          "short_name": "Khâm Thiên",
          "type": "Phường",
          "aliases": [
            "khâm thiên",
            "kham thien"
          ]
        },
        {
          "full_name": "Phường Láng Hạ",
          "short_name": "Láng Hạ",
          "type": "Phường",
          "aliases": [
            "láng hạ",
            "lang ha"
          ]
        },
        {
          "full_name": "Phường Láng Thượng",
          "short_name": "Láng Thượng",
          "type": "Phường",
          "aliases": [
            "láng thượng",
            "lang thuong"
          ]
        },
        {
          "full_name": "Phường Ô Chợ Dừa",
          "short_name": "Ô Chợ Dừa",
          "type": "Phường",
          "aliases": [
            "ô chợ dừa",
            "o cho dua"
          ]
        },
        {
          "full_name": "Phường Văn Miếu",
          "short_name": "Văn Miếu",
          "type": "Phường",
          "aliases": [
            "văn miếu",
            "van mieu"
          ]
        },
        {
          "full_name": "Phường Quốc Tử Giám",
          "short_name": "Quốc Tử Giám",
          "type": "Phường",
          "aliases": [
            "quốc tử giám",
            "quoc tu giam"
          ]
        },
        {
          "full_name": "Phường Thổ Quan",
          "short_name": "Thổ Quan",
          "type": "Phường",
          "aliases": [
            "thổ quan",
            "tho quan"
          ]
        },
        {
          "full_name": "Phường Kim Liên",
          "short_name": "Kim Liên",
          "type": "Phường",
          "aliases": [
            "kim liên",
            "kim lien"
          ]
        },
        {
          "full_name": "Phường Nam Đồng",
          "short_name": "Nam Đồng",
          "type": "Phường",
          "aliases": [
            "nam đồng",
            "nam dong"
          ]
        },
        {
          "full_name": "Phường Trung Phụng",
          "short_name": "Trung Phụng",
          "type": "Phường",
          "aliases": [
            "trung phụng",
            "trung phung"
          ]
        },
        {
          "full_name": "Phường Trung Tự",
          "short_name": "Trung Tự",
          "type": "Phường",
          "aliases": [
            "trung tự",
            "trung tu"
          ]
        },
        {
          "full_name": "Phường Phương Mai",
          "short_name": "Phương Mai",
          "type": "Phường",
          "aliases": [
            "phương mai",
            "phuong mai"
          ]
        },
        {
          "full_name": "Phường Quang Trung",
          "short_name": "Quang Trung",
          "type": "Phường",
          "aliases": [
            "quang trung",
            "p. quang trung"
          ]
        },
        {
          "full_name": "Phường Khương Thượng",
          "short_name": "Khương Thượng",
          "type": "Phường",
          "aliases": [
            "khương thượng",
            "khuong thuong"
          ]
        },
        {
          "full_name": "Phường Thịnh Quang",
          "short_name": "Thịnh Quang",
          "type": "Phường",
          "aliases": [
            "thịnh quang",
            "thinh quang"
          ]
        },
        {
          "full_name": "Phường Ngã Tư Sở",
          "short_name": "Ngã Tư Sở",
          "type": "Phường",
          "aliases": [
            "ngã tư sở",
            "nga tu so"
          ]
        }
      ],
      "Hoàn Kiếm": [
        {
          "full_name": "Phường Hàng Bạc",
          "short_name": "Hàng Bạc",
          "type": "Phường",
          "aliases": [
            "hàng bạc",
            "hang bac",
            "p. hàng bạc"
          ]
        },
        {
          "full_name": "Phường Hàng Buồm",
          "short_name": "Hàng Buồm",
          "type": "Phường",
          "aliases": [
            "hàng buồm",
            "hang buom"
          ]
        },
        {
          "full_name": "Phường Hàng Gai",
          "short_name": "Hàng Gai",
          "type": "Phường",
          "aliases": [
            "hàng gai",
            "hang gai"
          ]
        },
        {
          "full_name": "Phường Hàng Đào",
          "short_name": "Hàng Đào",
          "type": "Phường",
          "aliases": [
            "hàng đào",
            "hang dao"
          ]
        },
        {
          "full_name": "Phường Hàng Bồ",
          "short_name": "Hàng Bồ",
          "type": "Phường",
          "aliases": [
            "hàng bồ",
            "hang bo"
          ]
        },
        {
          "full_name": "Phường Hàng Bông",
          "short_name": "Hàng Bông",
          "type": "Phường",
          "aliases": [
            "hàng bông",
            "hang bong",
            "p. hàng bông"
          ]
        },
        {
          "full_name": "Phường Trần Hưng Đạo",
          "short_name": "Trần Hưng Đạo",
          "type": "Phường",
          "aliases": [
            "trần hưng đạo",
            "tran hung dao",
            "p. trần hưng đạo"
          ]
        },
        {
          "full_name": "Phường Cửa Đông",
          "short_name": "Cửa Đông",
          "type": "Phường",
          "aliases": [
            "cửa đông",
            "cua dong"
          ]
        },
        {
          "full_name": "Phường Cửa Nam",
          "short_name": "Cửa Nam",
          "type": "Phường",
          "aliases": [
            "cửa nam",
            "cua nam"
          ]
        },
        {
          "full_name": "Phường Tràng Tiền",
          "short_name": "Tràng Tiền",
          "type": "Phường",
          "aliases": [
            "tràng tiền",
            "trang tien"
          ]
        },
        {
          "full_name": "Phường Lý Thái Tổ",
          "short_name": "Lý Thái Tổ",
          "type": "Phường",
          "aliases": [
            "lý thái tổ",
            "ly thai to"
          ]
        },
        {
          "full_name": "Phường Phan Chu Trinh",
          "short_name": "Phan Chu Trinh",
          "type": "Phường",
          "aliases": [
            "phan chu trinh"
          ]
        },
        {
          "full_name": "Phường Hàng Bài",
          "short_name": "Hàng Bài",
          "type": "Phường",
          "aliases": [
            "hàng bài",
            "hang bai"
          ]
        },
        {
          "full_name": "Phường Hàng Mã",
          "short_name": "Hàng Mã",
          "type": "Phường",
          "aliases": [
            "hàng mã",
            "hang ma"
          ]
        },
        {
          "full_name": "Phường Hàng Trống",
          "short_name": "Hàng Trống",
          "type": "Phường",
          "aliases": [
            "hàng trống",
            "hang trong"
          ]
        },
        {
          "full_name": "Phường Phúc Tân",
          "short_name": "Phúc Tân",
          "type": "Phường",
          "aliases": [
            "phúc tân",
            "phuc tan"
          ]
        },
        {
          "full_name": "Phường Chương Dương",
          "short_name": "Chương Dương",
          "type": "Phường",
          "aliases": [
            "chương dương",
            "chuong duong"
          ]
        },
        {
          "full_name": "Phường Đồng Xuân",
          "short_name": "Đồng Xuân",
          "type": "Phường",
          "aliases": [
            "đồng xuân",
            "dong xuan"
          ]
        }
      ],
      "Ba Đình": [
        {
          "full_name": "Phường Cống Vị",
          "short_name": "Cống Vị",
          "type": "Phường",
          "aliases": [
            "cống vị",
            "cong vi"
          ]
        },
        {
          "full_name": "Phường Điện Biên",
          "short_name": "Điện Biên",
          "type": "Phường",
          "aliases": [
            "điện biên",
            "dien bien"
          ]
        },
        {
          "full_name": "Phường Đội Cấn",
          "short_name": "Đội Cấn",
          "type": "Phường",
          "aliases": [
            "đội cấn",
            "doi can"
          ]
        },
        {
          "full_name": "Phường Giảng Võ",
          "short_name": "Giảng Võ",
          "type": "Phường",
          "aliases": [
            "giảng võ",
            "giang vo"
          ]
        },
        {
          "full_name": "Phường Kim Mã",
          "short_name": "Kim Mã",
          "type": "Phường",
          "aliases": [
            "kim mã",
            "kim ma"
          ]
        },
        {
          "full_name": "Phường Liễu Giai",
          "short_name": "Liễu Giai",
          "type": "Phường",
          "aliases": [
            "liễu giai",
            "lieu giai"
          ]
        },
        {
          "full_name": "Phường Ngọc Hà",
          "short_name": "Ngọc Hà",
          "type": "Phường",
          "aliases": [
            "ngọc hà",
            "ngoc ha"
          ]
        },
        {
          "full_name": "Phường Ngọc Khánh",
          "short_name": "Ngọc Khánh",
          "type": "Phường",
          "aliases": [
            "ngọc khánh",
            "ngoc khanh"
          ]
        },
        {
          "full_name": "Phường Nguyễn Trung Trực",
          "short_name": "Nguyễn Trung Trực",
          "type": "Phường",
          "aliases": [
            "nguyễn trung trực",
            "nguyen trung truc"
          ]
        },
        {
          "full_name": "Phường Phúc Xá",
          "short_name": "Phúc Xá",
          "type": "Phường",
          "aliases": [
            "phúc xá",
            "phuc xa"
          ]
        },
        {
          "full_name": "Phường Quán Thánh",
          "short_name": "Quán Thánh",
          "type": "Phường",
          "aliases": [
            "quán thánh",
            "quan thanh"
          ]
        },
        {
          "full_name": "Phường Thành Công",
          "short_name": "Thành Công",
          "type": "Phường",
          "aliases": [
            "thành công",
            "thanh cong"
          ]
        },
        {
          "full_name": "Phường Trúc Bạch",
          "short_name": "Trúc Bạch",
          "type": "Phường",
          "aliases": [
            "trúc bạch",
            "truc bach"
          ]
        },
        {
          "full_name": "Phường Vĩnh Phúc",
          "short_name": "Vĩnh Phúc",
          "type": "Phường",
          "aliases": [
            "vĩnh phúc",
            "vinh phuc"
          ]
        }
      ],
      "Hai Bà Trưng": [
        {
          "full_name": "Phường Nguyễn Du",
          "short_name": "Nguyễn Du",
          "type": "Phường",
          "aliases": [
            "nguyễn du",
            "nguyen du"
          ]
        },
        {
          "full_name": "Phường Bách Khoa",
          "short_name": "Bách Khoa",
          "type": "Phường",
          "aliases": [
            "bách khoa",
            "bach khoa"
          ]
        },
        {
          "full_name": "Phường Bạch Đằng",
          "short_name": "Bạch Đằng",
          "type": "Phường",
          "aliases": [
            "bạch đằng",
            "bach dang"
          ]
        },
        {
          "full_name": "Phường Bạch Mai",
          "short_name": "Bạch Mai",
          "type": "Phường",
          "aliases": [
            "bạch mai",
            "bach mai"
          ]
        },
        {
          "full_name": "Phường Cầu Dền",
          "short_name": "Cầu Dền",
          "type": "Phường",
          "aliases": [
            "cầu dền",
            "cau den"
          ]
        },
        {
          "full_name": "Phường Đống Mác",
          "short_name": "Đống Mác",
          "type": "Phường",
          "aliases": [
            "đống mác",
            "dong mac"
          ]
        },
        {
          "full_name": "Phường Đồng Nhân",
          "short_name": "Đồng Nhân",
          "type": "Phường",
          "aliases": [
            "đồng nhân",
            "dong nhan"
          ]
        },
        {
          "full_name": "Phường Đồng Tâm",
          "short_name": "Đồng Tâm",
          "type": "Phường",
          "aliases": [
            "đồng tâm",
            "dong tam"
          ]
        },
        {
          "full_name": "Phường Lê Đại Hành",
          "short_name": "Lê Đại Hành",
          "type": "Phường",
          "aliases": [
            "lê đại hành",
            "le dai hanh"
          ]
        },
        {
          "full_name": "Phường Minh Khai",
          "short_name": "Minh Khai",
          "type": "Phường",
          "aliases": [
            "minh khai"
          ]
        },
        {
          "full_name": "Phường Phạm Đình Hổ",
          "short_name": "Phạm Đình Hổ",
          "type": "Phường",
          "aliases": [
            "phạm đình hổ",
            "pham dinh ho"
          ]
        },
        {
          "full_name": "Phường Phố Huế",
          "short_name": "Phố Huế",
          "type": "Phường",
          "aliases": [
            "phố huế",
            "pho hue"
          ]
        },
        {
          "full_name": "Phường Quỳnh Lôi",
          "short_name": "Quỳnh Lôi",
          "type": "Phường",
          "aliases": [
            "quỳnh lôi",
            "quynh loi"
          ]
        },
        {
          "full_name": "Phường Quỳnh Mai",
          "short_name": "Quỳnh Mai",
          "type": "Phường",
          "aliases": [
            "quỳnh mai",
            "quynh mai"
          ]
        },
        {
          "full_name": "Phường Thanh Lương",
          "short_name": "Thanh Lương",
          "type": "Phường",
          "aliases": [
            "thanh lương",
            "thanh luong"
          ]
        },
        {
          "full_name": "Phường Thanh Nhàn",
          "short_name": "Thanh Nhàn",
          "type": "Phường",
          "aliases": [
            "thanh nhàn",
            "thanh nhan"
          ]
        },
        {
          "full_name": "Phường Trương Định",
          "short_name": "Trương Định",
          "type": "Phường",
          "aliases": [
            "trương định",
            "truong dinh"
          ]
        },
        {
          "full_name": "Phường Vĩnh Tuy",
          "short_name": "Vĩnh Tuy",
          "type": "Phường",
          "aliases": [
            "vĩnh tuy",
            "vinh tuy"
          ]
        }
      ],
      "Tây Hồ": [
        {
          "full_name": "Phường Bưởi",
          "short_name": "Bưởi",
          "type": "Phường",
          "aliases": [
            "bưởi",
            "buoi"
          ]
        },
        {
          "full_name": "Phường Nhật Tân",
          "short_name": "Nhật Tân",
          "type": "Phường",
          "aliases": [
            "nhật tân",
            "nhat tan"
          ]
        },
        {
          "full_name": "Phường Phú Thượng",
          "short_name": "Phú Thượng",
          "type": "Phường",
          "aliases": [
            "phú thượng",
            "phu thuong"
          ]
        },
        {
          "full_name": "Phường Quảng An",
          "short_name": "Quảng An",
          "type": "Phường",
          "aliases": [
            "quảng an",
            "quang an"
          ]
        },
        {
          "full_name": "Phường Thụy Khuê",
          "short_name": "Thụy Khuê",
          "type": "Phường",
          "aliases": [
            "thụy khuê",
            "thuy khue"
          ]
        },
        {
          "full_name": "Phường Tứ Liên",
          "short_name": "Tứ Liên",
          "type": "Phường",
          "aliases": [
            "tứ liên",
            "tu lien"
          ]
        },
        {
          "full_name": "Phường Xuân La",
          "short_name": "Xuân La",
          "type": "Phường",
          "aliases": [
            "xuân la",
            "xuan la"
          ]
        },
        {
          "full_name": "Phường Yên Phụ",
          "short_name": "Yên Phụ",
          "type": "Phường",
          "aliases": [
            "yên phụ",
            "yen phu"
          ]
        }
      ],
      "Cầu Giấy": [
        {
          "full_name": "Phường Dịch Vọng",
          "short_name": "Dịch Vọng",
          "type": "Phường",
          "aliases": [
            "dịch vọng",
            "dich vong"
          ]
        },
        {
          "full_name": "Phường Dịch Vọng Hậu",
          "short_name": "Dịch Vọng Hậu",
          "type": "Phường",
          "aliases": [
            "dịch vọng hậu",
            "dich vong hau"
          ]
        },
        {
          "full_name": "Phường Mai Dịch",
          "short_name": "Mai Dịch",
          "type": "Phường",
          "aliases": [
            "mai dịch",
            "mai dich"
          ]
        },
        {
          "full_name": "Phường Nghĩa Đô",
          "short_name": "Nghĩa Đô",
          "type": "Phường",
          "aliases": [
            "nghĩa đô",
            "nghia do"
          ]
        },
        {
          "full_name": "Phường Nghĩa Tân",
          "short_name": "Nghĩa Tân",
          "type": "Phường",
          "aliases": [
            "nghĩa tân",
            "nghia tan"
          ]
        },
        {
          "full_name": "Phường Quan Hoa",
          "short_name": "Quan Hoa",
          "type": "Phường",
          "aliases": [
            "quan hoa"
          ]
        },
        {
          "full_name": "Phường Trung Hòa",
          "short_name": "Trung Hòa",
          "type": "Phường",
          "aliases": [
            "trung hòa",
            "trung hoa"
          ]
        },
        {
          "full_name": "Phường Yên Hòa",
          "short_name": "Yên Hòa",
          "type": "Phường",
          "aliases": [
            "yên hòa",
            "yen hoa"
          ]
        }
      ],
      "Sóc Sơn": [
        {
          "full_name": "Thị trấn Sóc Sơn",
          "short_name": "Sóc Sơn",
          "type": "Thị trấn",
          "aliases": [
            "thị trấn sóc sơn",
            "tt sóc sơn",
            "tt. sóc sơn",
            "soc son"
          ]
        },
        {
          "full_name": "Xã Tiền Phong",
          "short_name": "Tiền Phong",
          "type": "Xã",
          "aliases": [
            "xã tiền phong",
            "tien phong",
            "x. tiền phong"
          ]
        },
        {
          "full_name": "Xã Phù Linh",
          "short_name": "Phù Linh",
          "type": "Xã",
          "aliases": [
            "xã phù linh",
            "phu linh"
          ]
        },
        {
          "full_name": "Xã Bắc Sơn",
          "short_name": "Bắc Sơn",
          "type": "Xã",
          "aliases": [
            "xã bắc sơn",
            "bac son"
          ]
        },
        {
          "full_name": "Xã Minh Phú",
          "short_name": "Minh Phú",
          "type": "Xã",
          "aliases": [
            "xã minh phú",
            "minh phu"
          ]
        },
        {
          "full_name": "Xã Hiền Ninh",
          "short_name": "Hiền Ninh",
          "type": "Xã",
          "aliases": [
            "xã hiền ninh",
            "hien ninh"
          ]
        }
      ],
      "Đông Anh": [
        {
          "full_name": "Thị trấn Đông Anh",
          "short_name": "Đông Anh",
          "type": "Thị trấn",
          "aliases": [
            "thị trấn đông anh",
            "tt đông anh",
            "dong anh"
          ]
        },
        {
          "full_name": "Xã Kim Nỗ",
          "short_name": "Kim Nỗ",
          "type": "Xã",
          "aliases": [
            "xã kim nỗ",
            "kim no"
          ]
        },
        {
          "full_name": "Xã Hải Bối",
          "short_name": "Hải Bối",
          "type": "Xã",
          "aliases": [
            "xã hải bối",
            "hai boi"
          ]
        },
        {
          "full_name": "Xã Vĩnh Ngọc",
          "short_name": "Vĩnh Ngọc",
          "type": "Xã",
          "aliases": [
            "xã vĩnh ngọc",
            "vinh ngoc"
          ]
        },
        {
          "full_name": "Xã Tiên Dương",
          "short_name": "Tiên Dương",
          "type": "Xã",
          "aliases": [
            "xã tiên dương",
            "tien duong"
          ]
        }
      ]
    },
    "merged_mapping": {
      "Bùi Thị Xuân": "Phường Nguyễn Du",
      "Phường Bùi Thị Xuân": "Phường Nguyễn Du",
      "Phường Ngô Thì Nhậm": "Phường Phạm Đình Hổ"
    }
  },
  "Hồ Chí Minh": {
    "aliases": [
      "hồ chí minh",
      "ho chi minh",
      "tp hồ chí minh",
      "tp ho chi minh",
      "tp.hcm",
      "tphcm",
      "sài gòn",
      "sai gon"
    ],
    "districts": {
      "Quận 1": [
        {
          "full_name": "Phường Bến Nghé",
          "short_name": "Bến Nghé",
          "type": "Phường",
          "aliases": [
            "bến nghé",
            "ben nghe",
            "p. bến nghé"
          ]
        },
        {
          "full_name": "Phường Bến Thành",
          "short_name": "Bến Thành",
          "type": "Phường",
          "aliases": [
            "bến thành",
            "ben thanh",
            "p. bến thành"
          ]
        },
        {
          "full_name": "Phường Cầu Kho",
          "short_name": "Cầu Kho",
          "type": "Phường",
          "aliases": [
            "cầu kho",
            "cau kho"
          ]
        },
        {
          "full_name": "Phường Cầu Ông Lãnh",
          "short_name": "Cầu Ông Lãnh",
          "type": "Phường",
          "aliases": [
            "cầu ông lãnh",
            "cau ong lanh"
          ]
        },
        {
          "full_name": "Phường Cô Giang",
          "short_name": "Cô Giang",
          "type": "Phường",
          "aliases": [
            "cô giang",
            "co giang"
          ]
        },
        {
          "full_name": "Phường Đa Kao",
          "short_name": "Đa Kao",
          "type": "Phường",
          "aliases": [
            "đa kao",
            "da kao",
            "dakao"
          ]
        },
        {
          "full_name": "Phường Nguyễn Cư Trinh",
          "short_name": "Nguyễn Cư Trinh",
          "type": "Phường",
          "aliases": [
            "nguyễn cư trinh",
            "nguyen cu trinh"
          ]
        },
        {
          "full_name": "Phường Nguyễn Thái Bình",
          "short_name": "Nguyễn Thái Bình",
          "type": "Phường",
          "aliases": [
            "nguyễn thái bình",
            "nguyen thai binh"
          ]
        },
        {
          "full_name": "Phường Phạm Ngũ Lão",
          "short_name": "Phạm Ngũ Lão",
          "type": "Phường",
          "aliases": [
            "phạm ngũ lão",
            "pham ngu lao"
          ]
        },
        {
          "full_name": "Phường Tân Định",
          "short_name": "Tân Định",
          "type": "Phường",
          "aliases": [
            "tân định",
            "tan dinh",
            "p. tân định"
          ]
        }
      ],
      "Quận 3": [
        {
          "full_name": "Phường Võ Thị Sáu",
          "short_name": "Võ Thị Sáu",
          "type": "Phường",
          "aliases": [
            "võ thị sáu",
            "vo thi sau",
            "p. võ thị sáu"
          ]
        },
        {
          "full_name": "Phường 1",
          "short_name": "Phường 1",
          "type": "Phường",
          "aliases": [
            "phường 1",
            "p. 1",
            "p1",
            "ward 1"
          ]
        },
        {
          "full_name": "Phường 2",
          "short_name": "Phường 2",
          "type": "Phường",
          "aliases": [
            "phường 2",
            "p. 2",
            "p2",
            "ward 2"
          ]
        },
        {
          "full_name": "Phường 3",
          "short_name": "Phường 3",
          "type": "Phường",
          "aliases": [
            "phường 3",
            "p. 3",
            "p3",
            "ward 3"
          ]
        },
        {
          "full_name": "Phường 4",
          "short_name": "Phường 4",
          "type": "Phường",
          "aliases": [
            "phường 4",
            "p. 4",
            "p4",
            "ward 4"
          ]
        },
        {
          "full_name": "Phường 5",
          "short_name": "Phường 5",
          "type": "Phường",
          "aliases": [
            "phường 5",
            "p. 5",
            "p5",
            "ward 5"
          ]
        },
        {
          "full_name": "Phường 9",
          "short_name": "Phường 9",
          "type": "Phường",
          "aliases": [
            "phường 9",
            "p. 9",
            "p9",
            "ward 9"
          ]
        },
        {
          "full_name": "Phường 10",
          "short_name": "Phường 10",
          "type": "Phường",
          "aliases": [
            "phường 10",
            "p. 10",
            "p10",
            "ward 10"
          ]
        },
        {
          "full_name": "Phường 11",
          "short_name": "Phường 11",
          "type": "Phường",
          "aliases": [
            "phường 11",
            "p. 11",
            "p11",
            "ward 11"
          ]
        },
        {
          "full_name": "Phường 12",
          "short_name": "Phường 12",
          "type": "Phường",
          "aliases": [
            "phường 12",
            "p. 12",
            "p12",
            "ward 12"
          ]
        },
        {
          "full_name": "Phường 13",
          "short_name": "Phường 13",
          "type": "Phường",
          "aliases": [
            "phường 13",
            "p. 13",
            "p13",
            "ward 13"
          ]
        },
        {
          "full_name": "Phường 14",
          "short_name": "Phường 14",
          "type": "Phường",
          "aliases": [
            "phường 14",
            "p. 14",
            "p14",
            "ward 14"
          ]
        }
      ],
      "TP Thủ Đức": [
        {
          "full_name": "Phường Thảo Điền",
          "short_name": "Thảo Điền",
          "type": "Phường",
          "aliases": [
            "thảo điền",
            "thao dien",
            "p. thảo điền"
          ]
        },
        {
          "full_name": "Phường An Phú",
          "short_name": "An Phú",
          "type": "Phường",
          "aliases": [
            "an phú",
            "an phu"
          ]
        },
        {
          "full_name": "Phường An Khánh",
          "short_name": "An Khánh",
          "type": "Phường",
          "aliases": [
            "an khánh",
            "an khanh"
          ]
        },
        {
          "full_name": "Phường Bình An",
          "short_name": "Bình An",
          "type": "Phường",
          "aliases": [
            "bình an",
            "binh an"
          ]
        },
        {
          "full_name": "Phường Bình Trưng Đông",
          "short_name": "Bình Trưng Đông",
          "type": "Phường",
          "aliases": [
            "bình trưng đông",
            "binh trung dong"
          ]
        },
        {
          "full_name": "Phường Bình Trưng Tây",
          "short_name": "Bình Trưng Tây",
          "type": "Phường",
          "aliases": [
            "bình trưng tây",
            "binh trung tay"
          ]
        },
        {
          "full_name": "Phường Cát Lái",
          "short_name": "Cát Lái",
          "type": "Phường",
          "aliases": [
            "cát lái",
            "cat lai"
          ]
        },
        {
          "full_name": "Phường Thạnh Mỹ Lợi",
          "short_name": "Thạnh Mỹ Lợi",
          "type": "Phường",
          "aliases": [
            "thạnh mỹ lợi",
            "thanh my loi"
          ]
        },
        {
          "full_name": "Phường Thủ Thiêm",
          "short_name": "Thủ Thiêm",
          "type": "Phường",
          "aliases": [
            "thủ thiêm",
            "thu thiem"
          ]
        },
        {
          "full_name": "Phường Linh Trung",
          "short_name": "Linh Trung",
          "type": "Phường",
          "aliases": [
            "linh trung"
          ]
        },
        {
          "full_name": "Phường Linh Chiểu",
          "short_name": "Linh Chiểu",
          "type": "Phường",
          "aliases": [
            "linh chiểu",
            "linh chieu"
          ]
        },
        {
          "full_name": "Phường Hiệp Bình Chánh",
          "short_name": "Hiệp Bình Chánh",
          "type": "Phường",
          "aliases": [
            "hiệp bình chánh",
            "hiep binh chanh"
          ]
        },
        {
          "full_name": "Phường Hiệp Bình Phước",
          "short_name": "Hiệp Bình Phước",
          "type": "Phường",
          "aliases": [
            "hiệp bình phước",
            "hiep binh phuoc"
          ]
        }
      ]
    },
    "merged_mapping": {
      "Phường 6": "Phường Võ Thị Sáu",
      "Phường 7": "Phường Võ Thị Sáu",
      "Phường 8": "Phường Võ Thị Sáu"
    }
  },
  "Hải Phòng": {
    "aliases": [
      "hải phòng",
      "hai phong",
      "tp hải phòng",
      "thành phố hải phòng"
    ],
    "districts": {
      "Hồng Bàng": [
        {
          "full_name": "Phường Hoàng Văn Thụ",
          "short_name": "Hoàng Văn Thụ",
          "type": "Phường",
          "aliases": [
            "hoàng văn thụ",
            "hoang van thu"
          ]
        },
        {
          "full_name": "Phường Phan Bội Châu",
          "short_name": "Phan Bội Châu",
          "type": "Phường",
          "aliases": [
            "phan bội châu",
            "phan boi chau"
          ]
        },
        {
          "full_name": "Phường Minh Khai",
          "short_name": "Minh Khai",
          "type": "Phường",
          "aliases": [
            "minh khai"
          ]
        },
        {
          "full_name": "Phường Quán Toan",
          "short_name": "Quán Toan",
          "type": "Phường",
          "aliases": [
            "quán toan",
            "quan toan"
          ]
        },
        {
          "full_name": "Phường Hùng Vương",
          "short_name": "Hùng Vương",
          "type": "Phường",
          "aliases": [
            "hùng vương",
            "hung vuong"
          ]
        }
      ],
      "Ngô Quyền": [
        {
          "full_name": "Phường Cầu Đất",
          "short_name": "Cầu Đất",
          "type": "Phường",
          "aliases": [
            "cầu đất",
            "cau dat"
          ]
        },
        {
          "full_name": "Phường Lạc Viên",
          "short_name": "Lạc Viên",
          "type": "Phường",
          "aliases": [
            "lạc viên",
            "lac vien"
          ]
        },
        {
          "full_name": "Phường Máy Tơ",
          "short_name": "Máy Tơ",
          "type": "Phường",
          "aliases": [
            "máy tơ",
            "may to"
          ]
        },
        {
          "full_name": "Phường Vạn Mỹ",
          "short_name": "Vạn Mỹ",
          "type": "Phường",
          "aliases": [
            "vạn mỹ",
            "van my"
          ]
        },
        {
          "full_name": "Phường Đằng Giang",
          "short_name": "Đằng Giang",
          "type": "Phường",
          "aliases": [
            "đằng giang",
            "dang giang"
          ]
        }
      ],
      "Thủy Nguyên": [
        {
          "full_name": "Phường Núi Đèo",
          "short_name": "Núi Đèo",
          "type": "Phường",
          "aliases": [
            "núi đèo",
            "nui deo"
          ]
        },
        {
          "full_name": "Phường Minh Đức",
          "short_name": "Minh Đức",
          "type": "Phường",
          "aliases": [
            "minh đức",
            "minh duc"
          ]
        },
        {
          "full_name": "Xã Thủy Đường",
          "short_name": "Thủy Đường",
          "type": "Xã",
          "aliases": [
            "thủy đường",
            "thuy duong"
          ]
        }
      ]
    },
    "merged_mapping": {
      "Hạ Lý": "Phường Phan Bội Châu"
    }
  },
  "Cần Thơ": {
    "aliases": [
      "cần thơ",
      "can tho",
      "tp cần thơ",
      "tp. cần thơ",
      "thành phố cần thơ"
    ],
    "districts": {
      "Ninh Kiều": [
        {
          "full_name": "Phường Tân An",
          "short_name": "Tân An",
          "type": "Phường",
          "aliases": [
            "tân an",
            "tan an"
          ]
        },
        {
          "full_name": "Phường An Hội",
          "short_name": "An Hội",
          "type": "Phường",
          "aliases": [
            "an hội",
            "an hoi"
          ]
        },
        {
          "full_name": "Phường An Lạc",
          "short_name": "An Lạc",
          "type": "Phường",
          "aliases": [
            "an lạc",
            "an lac"
          ]
        },
        {
          "full_name": "Phường An Cư",
          "short_name": "An Cư",
          "type": "Phường",
          "aliases": [
            "an cư",
            "an cu"
          ]
        },
        {
          "full_name": "Phường An Khánh",
          "short_name": "An Khánh",
          "type": "Phường",
          "aliases": [
            "an khánh",
            "an khanh"
          ]
        },
        {
          "full_name": "Phường An Hòa",
          "short_name": "An Hòa",
          "type": "Phường",
          "aliases": [
            "an hòa",
            "an hoa"
          ]
        },
        {
          "full_name": "Phường Cái Khế",
          "short_name": "Cái Khế",
          "type": "Phường",
          "aliases": [
            "cái khế",
            "cai khe"
          ]
        },
        {
          "full_name": "Phường Hưng Lợi",
          "short_name": "Hưng Lợi",
          "type": "Phường",
          "aliases": [
            "hưng lợi",
            "hung loi"
          ]
        },
        {
          "full_name": "Phường Xuân Khánh",
          "short_name": "Xuân Khánh",
          "type": "Phường",
          "aliases": [
            "xuân khánh",
            "xuan khanh"
          ]
        }
      ],
      "Cái Răng": [
        {
          "full_name": "Phường Lê Bình",
          "short_name": "Lê Bình",
          "type": "Phường",
          "aliases": [
            "lê bình",
            "le binh"
          ]
        },
        {
          "full_name": "Phường Hưng Phú",
          "short_name": "Hưng Phú",
          "type": "Phường",
          "aliases": [
            "hưng phú",
            "hung phu"
          ]
        },
        {
          "full_name": "Phường Hưng Thạnh",
          "short_name": "Hưng Thạnh",
          "type": "Phường",
          "aliases": [
            "hưng thạnh",
            "hung thanh"
          ]
        },
        {
          "full_name": "Phường Ba Láng",
          "short_name": "Ba Láng",
          "type": "Phường",
          "aliases": [
            "ba láng",
            "ba lang"
          ]
        }
      ]
    },
    "merged_mapping": {
      "An Phú": "Phường An Cư"
    }
  },
  "Thừa Thiên Huế": {
    "aliases": [
      "thừa thiên huế",
      "thừa thiên - huế",
      "thua thien hue",
      "huế",
      "hue",
      "tp huế",
      "thành phố huế"
    ],
    "districts": {
      "TP Huế": [
        {
          "full_name": "Phường Vĩnh Ninh",
          "short_name": "Vĩnh Ninh",
          "type": "Phường",
          "aliases": [
            "vĩnh ninh",
            "vinh ninh"
          ]
        },
        {
          "full_name": "Phường Phú Hội",
          "short_name": "Phú Hội",
          "type": "Phường",
          "aliases": [
            "phú hội",
            "phu hoi"
          ]
        },
        {
          "full_name": "Phường Phú Nhuận",
          "short_name": "Phú Nhuận",
          "type": "Phường",
          "aliases": [
            "phú nhuận",
            "phu nhuan"
          ]
        },
        {
          "full_name": "Phường Thuận Lộc",
          "short_name": "Thuận Lộc",
          "type": "Phường",
          "aliases": [
            "thuận lộc",
            "thuan loc"
          ]
        },
        {
          "full_name": "Phường Thuận Thành",
          "short_name": "Thuận Thành",
          "type": "Phường",
          "aliases": [
            "thuận thành",
            "thuan thanh"
          ]
        },
        {
          "full_name": "Phường Tây Lộc",
          "short_name": "Tây Lộc",
          "type": "Phường",
          "aliases": [
            "tây lộc",
            "tay loc"
          ]
        },
        {
          "full_name": "Phường Thuận Hòa",
          "short_name": "Thuận Hòa",
          "type": "Phường",
          "aliases": [
            "thuận hòa",
            "thuan hoa"
          ]
        },
        {
          "full_name": "Phường Xuân Phú",
          "short_name": "Xuân Phú",
          "type": "Phường",
          "aliases": [
            "xuân phú",
            "xuan phu"
          ]
        },
        {
          "full_name": "Phường Vỹ Dạ",
          "short_name": "Vỹ Dạ",
          "type": "Phường",
          "aliases": [
            "vỹ dạ",
            "vy da"
          ]
        },
        {
          "full_name": "Phường Hương Sơ",
          "short_name": "Hương Sơ",
          "type": "Phường",
          "aliases": [
            "hương sơ",
            "huong so"
          ]
        },
        {
          "full_name": "Phường Thủy Xuân",
          "short_name": "Thủy Xuân",
          "type": "Phường",
          "aliases": [
            "thủy xuân",
            "thuy xuan"
          ]
        },
        {
          "full_name": "Phường An Cựu",
          "short_name": "An Cựu",
          "type": "Phường",
          "aliases": [
            "an cựu",
            "an cuu"
          ]
        },
        {
          "full_name": "Phường An Đông",
          "short_name": "An Đông",
          "type": "Phường",
          "aliases": [
            "an đông",
            "an dong"
          ]
        },
        {
          "full_name": "Phường Thuận An",
          "short_name": "Thuận An",
          "type": "Phường",
          "aliases": [
            "thuận an",
            "thuan an"
          ]
        }
      ]
    },
    "merged_mapping": {
      "Phú Cát": "Phường Gia Hội",
      "Phú Hiệp": "Phường Gia Hội"
    }
  },
  "Quảng Ninh": {
    "aliases": [
      "quảng ninh",
      "quang ninh",
      "hạ long",
      "ha long",
      "uông bí",
      "cẩm phả",
      "móng cái"
    ],
    "districts": {
      "Hạ Long": [
        {
          "full_name": "Phường Bãi Cháy",
          "short_name": "Bãi Cháy",
          "type": "Phường",
          "aliases": [
            "bãi cháy",
            "bai chay"
          ]
        },
        {
          "full_name": "Phường Hòn Gai",
          "short_name": "Hòn Gai",
          "type": "Phường",
          "aliases": [
            "hòn gai",
            "hon gai"
          ]
        },
        {
          "full_name": "Phường Hồng Gai",
          "short_name": "Hồng Gai",
          "type": "Phường",
          "aliases": [
            "hồng gai",
            "hong gai"
          ]
        },
        {
          "full_name": "Phường Bạch Đằng",
          "short_name": "Bạch Đằng",
          "type": "Phường",
          "aliases": [
            "bạch đằng",
            "bach dang"
          ]
        },
        {
          "full_name": "Phường Cao Thắng",
          "short_name": "Cao Thắng",
          "type": "Phường",
          "aliases": [
            "cao thắng",
            "cao thang"
          ]
        },
        {
          "full_name": "Phường Cao Xanh",
          "short_name": "Cao Xanh",
          "type": "Phường",
          "aliases": [
            "cao xanh"
          ]
        },
        {
          "full_name": "Phường Giếng Đáy",
          "short_name": "Giếng Đáy",
          "type": "Phường",
          "aliases": [
            "giếng đáy",
            "gieng day"
          ]
        },
        {
          "full_name": "Phường Hà Khẩu",
          "short_name": "Hà Khẩu",
          "type": "Phường",
          "aliases": [
            "hà khẩu",
            "ha khau"
          ]
        },
        {
          "full_name": "Phường Hồng Hà",
          "short_name": "Hồng Hà",
          "type": "Phường",
          "aliases": [
            "hồng hà",
            "hong ha"
          ]
        },
        {
          "full_name": "Phường Hồng Hải",
          "short_name": "Hồng Hải",
          "type": "Phường",
          "aliases": [
            "hồng hải",
            "hong hai"
          ]
        },
        {
          "full_name": "Phường Hùng Thắng",
          "short_name": "Hùng Thắng",
          "type": "Phường",
          "aliases": [
            "hùng thắng",
            "hung thang"
          ]
        },
        {
          "full_name": "Phường Tuần Châu",
          "short_name": "Tuần Châu",
          "type": "Phường",
          "aliases": [
            "tuần châu",
            "tuan chau"
          ]
        }
      ],
      "Cẩm Phả": [
        {
          "full_name": "Phường Cẩm Trung",
          "short_name": "Cẩm Trung",
          "type": "Phường",
          "aliases": [
            "cẩm trung",
            "cam trung"
          ]
        },
        {
          "full_name": "Phường Cẩm Thành",
          "short_name": "Cẩm Thành",
          "type": "Phường",
          "aliases": [
            "cẩm thành",
            "cam thanh"
          ]
        },
        {
          "full_name": "Phường Cẩm Tây",
          "short_name": "Cẩm Tây",
          "type": "Phường",
          "aliases": [
            "cẩm tây",
            "cam tay"
          ]
        },
        {
          "full_name": "Phường Cẩm Bình",
          "short_name": "Cẩm Bình",
          "type": "Phường",
          "aliases": [
            "cẩm bình",
            "cam binh"
          ]
        },
        {
          "full_name": "Phường Cửa Ông",
          "short_name": "Cửa Ông",
          "type": "Phường",
          "aliases": [
            "cửa ông",
            "cua ong"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Khánh Hòa": {
    "aliases": [
      "khánh hòa",
      "khanh hoa",
      "nha trang",
      "cam ranh",
      "ninh hòa"
    ],
    "districts": {
      "Nha Trang": [
        {
          "full_name": "Phường Lộc Thọ",
          "short_name": "Lộc Thọ",
          "type": "Phường",
          "aliases": [
            "lộc thọ",
            "loc tho"
          ]
        },
        {
          "full_name": "Phường Tân Lập",
          "short_name": "Tân Lập",
          "type": "Phường",
          "aliases": [
            "tân lập",
            "tan lap"
          ]
        },
        {
          "full_name": "Phường Phước Tiến",
          "short_name": "Phước Tiến",
          "type": "Phường",
          "aliases": [
            "phước tiến",
            "phuoc tien"
          ]
        },
        {
          "full_name": "Phường Phước Tân",
          "short_name": "Phước Tân",
          "type": "Phường",
          "aliases": [
            "phước tân",
            "phuoc tan"
          ]
        },
        {
          "full_name": "Phường Phước Hòa",
          "short_name": "Phước Hòa",
          "type": "Phường",
          "aliases": [
            "phước hòa",
            "phuoc hoa"
          ]
        },
        {
          "full_name": "Phường Vĩnh Nguyên",
          "short_name": "Vĩnh Nguyên",
          "type": "Phường",
          "aliases": [
            "vĩnh nguyên",
            "vinh nguyen"
          ]
        },
        {
          "full_name": "Phường Vĩnh Trường",
          "short_name": "Vĩnh Trường",
          "type": "Phường",
          "aliases": [
            "vĩnh trường",
            "vinh truong"
          ]
        },
        {
          "full_name": "Phường Vĩnh Hải",
          "short_name": "Vĩnh Hải",
          "type": "Phường",
          "aliases": [
            "vĩnh hải",
            "vinh hai"
          ]
        },
        {
          "full_name": "Phường Vĩnh Phước",
          "short_name": "Vĩnh Phước",
          "type": "Phường",
          "aliases": [
            "vĩnh phước",
            "vinh phuoc"
          ]
        },
        {
          "full_name": "Phường Vĩnh Thọ",
          "short_name": "Vĩnh Thọ",
          "type": "Phường",
          "aliases": [
            "vĩnh thọ",
            "vinh tho"
          ]
        },
        {
          "full_name": "Phường Xương Huân",
          "short_name": "Xương Huân",
          "type": "Phường",
          "aliases": [
            "xương huân",
            "xuong huan"
          ]
        },
        {
          "full_name": "Phường Vạn Thắng",
          "short_name": "Vạn Thắng",
          "type": "Phường",
          "aliases": [
            "vạn thắng",
            "van thang"
          ]
        },
        {
          "full_name": "Phường Vạn Thạnh",
          "short_name": "Vạn Thạnh",
          "type": "Phường",
          "aliases": [
            "vạn thạnh",
            "van thanh"
          ]
        }
      ],
      "Cam Ranh": [
        {
          "full_name": "Phường Cam Lợi",
          "short_name": "Cam Lợi",
          "type": "Phường",
          "aliases": [
            "cam lợi",
            "cam loi"
          ]
        },
        {
          "full_name": "Phường Cam Linh",
          "short_name": "Cam Linh",
          "type": "Phường",
          "aliases": [
            "cam linh"
          ]
        },
        {
          "full_name": "Phường Ba Ngòi",
          "short_name": "Ba Ngòi",
          "type": "Phường",
          "aliases": [
            "ba ngòi",
            "ba ngoi"
          ]
        }
      ]
    },
    "merged_mapping": {
      "Phương Sơn": "Phường Phương Sài"
    }
  },
  "Bà Rịa - Vũng Tàu": {
    "aliases": [
      "bà rịa - vũng tàu",
      "bà rịa vũng tàu",
      "ba ria vung tau",
      "vũng tàu",
      "vung tau",
      "bà rịa",
      "ba ria",
      "côn đảo"
    ],
    "districts": {
      "Vũng Tàu": [
        {
          "full_name": "Phường 1",
          "short_name": "Phường 1",
          "type": "Phường",
          "aliases": [
            "phường 1",
            "p1"
          ]
        },
        {
          "full_name": "Phường 2",
          "short_name": "Phường 2",
          "type": "Phường",
          "aliases": [
            "phường 2",
            "p2"
          ]
        },
        {
          "full_name": "Phường 3",
          "short_name": "Phường 3",
          "type": "Phường",
          "aliases": [
            "phường 3",
            "p3"
          ]
        },
        {
          "full_name": "Phường 4",
          "short_name": "Phường 4",
          "type": "Phường",
          "aliases": [
            "phường 4",
            "p4"
          ]
        },
        {
          "full_name": "Phường 5",
          "short_name": "Phường 5",
          "type": "Phường",
          "aliases": [
            "phường 5",
            "p5"
          ]
        },
        {
          "full_name": "Phường 7",
          "short_name": "Phường 7",
          "type": "Phường",
          "aliases": [
            "phường 7",
            "p7"
          ]
        },
        {
          "full_name": "Phường 8",
          "short_name": "Phường 8",
          "type": "Phường",
          "aliases": [
            "phường 8",
            "p8"
          ]
        },
        {
          "full_name": "Phường 9",
          "short_name": "Phường 9",
          "type": "Phường",
          "aliases": [
            "phường 9",
            "p9"
          ]
        },
        {
          "full_name": "Phường 10",
          "short_name": "Phường 10",
          "type": "Phường",
          "aliases": [
            "phường 10",
            "p10"
          ]
        },
        {
          "full_name": "Phường 11",
          "short_name": "Phường 11",
          "type": "Phường",
          "aliases": [
            "phường 11",
            "p11"
          ]
        },
        {
          "full_name": "Phường 12",
          "short_name": "Phường 12",
          "type": "Phường",
          "aliases": [
            "phường 12",
            "p12"
          ]
        },
        {
          "full_name": "Phường Thắng Nhì",
          "short_name": "Thắng Nhì",
          "type": "Phường",
          "aliases": [
            "thắng nhì",
            "thang nhi"
          ]
        },
        {
          "full_name": "Phường Thắng Tam",
          "short_name": "Thắng Tam",
          "type": "Phường",
          "aliases": [
            "thắng tam",
            "thang tam"
          ]
        },
        {
          "full_name": "Phường Thắng Nhất",
          "short_name": "Thắng Nhất",
          "type": "Phường",
          "aliases": [
            "thắng nhất",
            "thang nhat"
          ]
        },
        {
          "full_name": "Phường Rạch Dừa",
          "short_name": "Rạch Dừa",
          "type": "Phường",
          "aliases": [
            "rạch dừa",
            "rach dua"
          ]
        },
        {
          "full_name": "Phường Nguyễn An Ninh",
          "short_name": "Nguyễn An Ninh",
          "type": "Phường",
          "aliases": [
            "nguyễn an ninh",
            "nguyen an ninh"
          ]
        }
      ],
      "Bà Rịa": [
        {
          "full_name": "Phường Phước Hưng",
          "short_name": "Phước Hưng",
          "type": "Phường",
          "aliases": [
            "phước hưng",
            "phuoc hung"
          ]
        },
        {
          "full_name": "Phường Phước Trung",
          "short_name": "Phước Trung",
          "type": "Phường",
          "aliases": [
            "phước trung",
            "phuoc trung"
          ]
        },
        {
          "full_name": "Phường Phước Hiệp",
          "short_name": "Phước Hiệp",
          "type": "Phường",
          "aliases": [
            "phước hiệp",
            "phuoc hiep"
          ]
        },
        {
          "full_name": "Phường Phước Nguyên",
          "short_name": "Phước Nguyên",
          "type": "Phường",
          "aliases": [
            "phước nguyên",
            "phuoc nguyen"
          ]
        },
        {
          "full_name": "Phường Long Hương",
          "short_name": "Long Hương",
          "type": "Phường",
          "aliases": [
            "long hương",
            "long huong"
          ]
        },
        {
          "full_name": "Phường Long Toàn",
          "short_name": "Long Toàn",
          "type": "Phường",
          "aliases": [
            "long toàn",
            "long toan"
          ]
        },
        {
          "full_name": "Phường Long Tâm",
          "short_name": "Long Tâm",
          "type": "Phường",
          "aliases": [
            "long tâm",
            "long tam"
          ]
        },
        {
          "full_name": "Phường Kim Dinh",
          "short_name": "Kim Dinh",
          "type": "Phường",
          "aliases": [
            "kim dinh"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Lâm Đồng": {
    "aliases": [
      "lâm đồng",
      "lam dong",
      "đà lạt",
      "da lat",
      "bảo lộc",
      "bao loc"
    ],
    "districts": {
      "Đà Lạt": [
        {
          "full_name": "Phường 1",
          "short_name": "Phường 1",
          "type": "Phường",
          "aliases": [
            "phường 1",
            "p1"
          ]
        },
        {
          "full_name": "Phường 2",
          "short_name": "Phường 2",
          "type": "Phường",
          "aliases": [
            "phường 2",
            "p2"
          ]
        },
        {
          "full_name": "Phường 3",
          "short_name": "Phường 3",
          "type": "Phường",
          "aliases": [
            "phường 3",
            "p3"
          ]
        },
        {
          "full_name": "Phường 4",
          "short_name": "Phường 4",
          "type": "Phường",
          "aliases": [
            "phường 4",
            "p4"
          ]
        },
        {
          "full_name": "Phường 5",
          "short_name": "Phường 5",
          "type": "Phường",
          "aliases": [
            "phường 5",
            "p5"
          ]
        },
        {
          "full_name": "Phường 6",
          "short_name": "Phường 6",
          "type": "Phường",
          "aliases": [
            "phường 6",
            "p6"
          ]
        },
        {
          "full_name": "Phường 7",
          "short_name": "Phường 7",
          "type": "Phường",
          "aliases": [
            "phường 7",
            "p7"
          ]
        },
        {
          "full_name": "Phường 8",
          "short_name": "Phường 8",
          "type": "Phường",
          "aliases": [
            "phường 8",
            "p8"
          ]
        },
        {
          "full_name": "Phường 9",
          "short_name": "Phường 9",
          "type": "Phường",
          "aliases": [
            "phường 9",
            "p9"
          ]
        },
        {
          "full_name": "Phường 10",
          "short_name": "Phường 10",
          "type": "Phường",
          "aliases": [
            "phường 10",
            "p10"
          ]
        },
        {
          "full_name": "Phường 11",
          "short_name": "Phường 11",
          "type": "Phường",
          "aliases": [
            "phường 11",
            "p11"
          ]
        },
        {
          "full_name": "Phường 12",
          "short_name": "Phường 12",
          "type": "Phường",
          "aliases": [
            "phường 12",
            "p12"
          ]
        }
      ],
      "Bảo Lộc": [
        {
          "full_name": "Phường 1",
          "short_name": "Phường 1",
          "type": "Phường",
          "aliases": [
            "phường 1"
          ]
        },
        {
          "full_name": "Phường 2",
          "short_name": "Phường 2",
          "type": "Phường",
          "aliases": [
            "phường 2"
          ]
        },
        {
          "full_name": "Phường B'Lao",
          "short_name": "B'Lao",
          "type": "Phường",
          "aliases": [
            "b'lao",
            "blao"
          ]
        },
        {
          "full_name": "Phường Lộc Phát",
          "short_name": "Lộc Phát",
          "type": "Phường",
          "aliases": [
            "lộc phát",
            "loc phat"
          ]
        },
        {
          "full_name": "Phường Lộc Sơn",
          "short_name": "Lộc Sơn",
          "type": "Phường",
          "aliases": [
            "lộc sơn",
            "loc son"
          ]
        },
        {
          "full_name": "Phường Lộc Tiến",
          "short_name": "Lộc Tiến",
          "type": "Phường",
          "aliases": [
            "lộc tiến",
            "loc tien"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Bình Định": {
    "aliases": [
      "bình định",
      "binh dinh",
      "quy nhơn",
      "quy nhon",
      "an nhơn",
      "hoài nhơn"
    ],
    "districts": {
      "Quy Nhơn": [
        {
          "full_name": "Phường Lê Lợi",
          "short_name": "Lê Lợi",
          "type": "Phường",
          "aliases": [
            "lê lợi",
            "le loi"
          ]
        },
        {
          "full_name": "Phường Trần Hưng Đạo",
          "short_name": "Trần Hưng Đạo",
          "type": "Phường",
          "aliases": [
            "trần hưng đạo",
            "tran hung dao"
          ]
        },
        {
          "full_name": "Phường Lý Thường Kiệt",
          "short_name": "Lý Thường Kiệt",
          "type": "Phường",
          "aliases": [
            "lý thường kiệt",
            "ly thuong kiet"
          ]
        },
        {
          "full_name": "Phường Nguyễn Văn Cừ",
          "short_name": "Nguyễn Văn Cừ",
          "type": "Phường",
          "aliases": [
            "nguyễn văn cừ",
            "nguyen van cu"
          ]
        },
        {
          "full_name": "Phường Quang Trung",
          "short_name": "Quang Trung",
          "type": "Phường",
          "aliases": [
            "quang trung"
          ]
        },
        {
          "full_name": "Phường Thị Nại",
          "short_name": "Thị Nại",
          "type": "Phường",
          "aliases": [
            "thị nại",
            "thi nai"
          ]
        },
        {
          "full_name": "Phường Ngô Mây",
          "short_name": "Ngô Mây",
          "type": "Phường",
          "aliases": [
            "ngô mây",
            "ngo may"
          ]
        },
        {
          "full_name": "Phường Đống Đa",
          "short_name": "Đống Đa",
          "type": "Phường",
          "aliases": [
            "đống đa",
            "dong da"
          ]
        },
        {
          "full_name": "Phường Ghềnh Ráng",
          "short_name": "Ghềnh Ráng",
          "type": "Phường",
          "aliases": [
            "ghềnh ráng",
            "ghenh rang"
          ]
        },
        {
          "full_name": "Phường Bùi Thị Xuân",
          "short_name": "Bùi Thị Xuân",
          "type": "Phường",
          "aliases": [
            "bùi thị xuân",
            "bui thi xuan"
          ]
        },
        {
          "full_name": "Phường Trần Phú",
          "short_name": "Trần Phú",
          "type": "Phường",
          "aliases": [
            "trần phú",
            "tran phu"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Kiên Giang": {
    "aliases": [
      "kiên giang",
      "kien giang",
      "rạch giá",
      "rach gia",
      "phú quốc",
      "phu quoc",
      "hà tiên",
      "ha tien"
    ],
    "districts": {
      "Phú Quốc": [
        {
          "full_name": "Phường Dương Đông",
          "short_name": "Dương Đông",
          "type": "Phường",
          "aliases": [
            "dương đông",
            "duong dong",
            "thị trấn dương đông",
            "tt dương đông"
          ]
        },
        {
          "full_name": "Phường An Thới",
          "short_name": "An Thới",
          "type": "Phường",
          "aliases": [
            "an thới",
            "an thoi",
            "thị trấn an thới"
          ]
        },
        {
          "full_name": "Xã Gành Dầu",
          "short_name": "Gành Dầu",
          "type": "Xã",
          "aliases": [
            "gành dầu",
            "ganh dau"
          ]
        },
        {
          "full_name": "Xã Cửa Cạn",
          "short_name": "Cửa Cạn",
          "type": "Xã",
          "aliases": [
            "cửa cạn",
            "cua can"
          ]
        },
        {
          "full_name": "Xã Cửa Dương",
          "short_name": "Cửa Dương",
          "type": "Xã",
          "aliases": [
            "cửa dương",
            "cua duong"
          ]
        },
        {
          "full_name": "Xã Hàm Ninh",
          "short_name": "Hàm Ninh",
          "type": "Xã",
          "aliases": [
            "hàm ninh",
            "ham ninh"
          ]
        },
        {
          "full_name": "Xã Dương Tơ",
          "short_name": "Dương Tơ",
          "type": "Xã",
          "aliases": [
            "dương tơ",
            "duong to"
          ]
        },
        {
          "full_name": "Xã Bãi Thơm",
          "short_name": "Bãi Thơm",
          "type": "Xã",
          "aliases": [
            "bãi thơm",
            "bai thom"
          ]
        }
      ],
      "Rạch Giá": [
        {
          "full_name": "Phường Vĩnh Thanh Vân",
          "short_name": "Vĩnh Thanh Vân",
          "type": "Phường",
          "aliases": [
            "vĩnh thanh vân",
            "vinh thanh van"
          ]
        },
        {
          "full_name": "Phường Vĩnh Lạc",
          "short_name": "Vĩnh Lạc",
          "type": "Phường",
          "aliases": [
            "vĩnh lạc",
            "vinh lac"
          ]
        },
        {
          "full_name": "Phường Vĩnh Bảo",
          "short_name": "Vĩnh Bảo",
          "type": "Phường",
          "aliases": [
            "vĩnh bảo",
            "vinh bao"
          ]
        },
        {
          "full_name": "Phường Vĩnh Quang",
          "short_name": "Vĩnh Quang",
          "type": "Phường",
          "aliases": [
            "vĩnh quang",
            "vinh quang"
          ]
        },
        {
          "full_name": "Phường An Hòa",
          "short_name": "An Hòa",
          "type": "Phường",
          "aliases": [
            "an hòa",
            "an hoa"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Nghệ An": {
    "aliases": [
      "nghệ an",
      "nghe an",
      "vinh",
      "tp vinh",
      "cửa lò",
      "cua lo"
    ],
    "districts": {
      "TP Vinh": [
        {
          "full_name": "Phường Lê Mao",
          "short_name": "Lê Mao",
          "type": "Phường",
          "aliases": [
            "lê mao",
            "le mao"
          ]
        },
        {
          "full_name": "Phường Quang Trung",
          "short_name": "Quang Trung",
          "type": "Phường",
          "aliases": [
            "quang trung"
          ]
        },
        {
          "full_name": "Phường Hưng Dũng",
          "short_name": "Hưng Dũng",
          "type": "Phường",
          "aliases": [
            "hưng dũng",
            "hung dung"
          ]
        },
        {
          "full_name": "Phường Hưng Bình",
          "short_name": "Hưng Bình",
          "type": "Phường",
          "aliases": [
            "hưng bình",
            "hung binh"
          ]
        },
        {
          "full_name": "Phường Hưng Phúc",
          "short_name": "Hưng Phúc",
          "type": "Phường",
          "aliases": [
            "hưng phúc",
            "hung phuc"
          ]
        },
        {
          "full_name": "Phường Trường Thi",
          "short_name": "Trường Thi",
          "type": "Phường",
          "aliases": [
            "trường thi",
            "truong thi"
          ]
        },
        {
          "full_name": "Phường Hà Huy Tập",
          "short_name": "Hà Huy Tập",
          "type": "Phường",
          "aliases": [
            "hà huy tập",
            "ha huy tap"
          ]
        },
        {
          "full_name": "Phường Bến Thủy",
          "short_name": "Bến Thủy",
          "type": "Phường",
          "aliases": [
            "bến thủy",
            "ben thuy"
          ]
        },
        {
          "full_name": "Phường Cửa Nam",
          "short_name": "Cửa Nam",
          "type": "Phường",
          "aliases": [
            "cửa nam",
            "cua nam"
          ]
        },
        {
          "full_name": "Phường Đội Cung",
          "short_name": "Đội Cung",
          "type": "Phường",
          "aliases": [
            "đội cung",
            "doi cung"
          ]
        },
        {
          "full_name": "Phường Quán Bàu",
          "short_name": "Quán Bàu",
          "type": "Phường",
          "aliases": [
            "quán bàu",
            "quan bau"
          ]
        }
      ],
      "TX Cửa Lò": [
        {
          "full_name": "Phường Nghi Hương",
          "short_name": "Nghi Hương",
          "type": "Phường",
          "aliases": [
            "nghi hương",
            "nghi huong"
          ]
        },
        {
          "full_name": "Phường Nghi Thu",
          "short_name": "Nghi Thu",
          "type": "Phường",
          "aliases": [
            "nghi thu"
          ]
        },
        {
          "full_name": "Phường Nghi Thủy",
          "short_name": "Nghi Thủy",
          "type": "Phường",
          "aliases": [
            "nghi thủy",
            "nghi thuy"
          ]
        },
        {
          "full_name": "Phường Thu Thủy",
          "short_name": "Thu Thủy",
          "type": "Phường",
          "aliases": [
            "thu thủy",
            "thu thuy"
          ]
        }
      ]
    },
    "merged_mapping": {
      "Hồng Sơn": "Phường Lê Mao"
    }
  },
  "Bắc Giang": {
    "aliases": [
      "bắc giang",
      "bac giang",
      "tp bắc giang",
      "việt yên",
      "yên dũng"
    ],
    "districts": {
      "TP Bắc Giang": [
        {
          "full_name": "Phường Ngô Quyền",
          "short_name": "Ngô Quyền",
          "type": "Phường",
          "aliases": [
            "ngô quyền",
            "ngo quyen"
          ]
        },
        {
          "full_name": "Phường Trần Phú",
          "short_name": "Trần Phú",
          "type": "Phường",
          "aliases": [
            "trần phú",
            "tran phu"
          ]
        },
        {
          "full_name": "Phường Lê Lợi",
          "short_name": "Lê Lợi",
          "type": "Phường",
          "aliases": [
            "lê lợi",
            "le loi"
          ]
        },
        {
          "full_name": "Phường Hoàng Văn Thụ",
          "short_name": "Hoàng Văn Thụ",
          "type": "Phường",
          "aliases": [
            "hoàng văn thụ",
            "hoang van thu"
          ]
        },
        {
          "full_name": "Phường Dĩnh Kế",
          "short_name": "Dĩnh Kế",
          "type": "Phường",
          "aliases": [
            "dĩnh kế",
            "dinh ke"
          ]
        },
        {
          "full_name": "Phường Xương Giang",
          "short_name": "Xương Giang",
          "type": "Phường",
          "aliases": [
            "xương giang",
            "xuong giang"
          ]
        },
        {
          "full_name": "Phường Đa Mai",
          "short_name": "Đa Mai",
          "type": "Phường",
          "aliases": [
            "đa mai",
            "da mai"
          ]
        }
      ]
    },
    "merged_mapping": {
      "Trần Nguyên Hãn": "Phường Ngô Quyền"
    }
  },
  "Nam Định": {
    "aliases": [
      "nam định",
      "nam dinh",
      "tp nam định"
    ],
    "districts": {
      "TP Nam Định": [
        {
          "full_name": "Phường Vị Hoàng",
          "short_name": "Vị Hoàng",
          "type": "Phường",
          "aliases": [
            "vị hoàng",
            "vi hoang"
          ]
        },
        {
          "full_name": "Phường Vị Xuyên",
          "short_name": "Vị Xuyên",
          "type": "Phường",
          "aliases": [
            "vị xuyên",
            "vi xuyen"
          ]
        },
        {
          "full_name": "Phường Phan Đình Phùng",
          "short_name": "Phan Đình Phùng",
          "type": "Phường",
          "aliases": [
            "phan đình phùng",
            "phan dinh phung"
          ]
        },
        {
          "full_name": "Phường Trần Hưng Đạo",
          "short_name": "Trần Hưng Đạo",
          "type": "Phường",
          "aliases": [
            "trần hưng đạo",
            "tran hung dao"
          ]
        },
        {
          "full_name": "Phường Năng Tĩnh",
          "short_name": "Năng Tĩnh",
          "type": "Phường",
          "aliases": [
            "năng tĩnh",
            "nang tinh"
          ]
        },
        {
          "full_name": "Phường Cửa Bắc",
          "short_name": "Cửa Bắc",
          "type": "Phường",
          "aliases": [
            "cửa bắc",
            "cua bac"
          ]
        },
        {
          "full_name": "Phường Cửa Nam",
          "short_name": "Cửa Nam",
          "type": "Phường",
          "aliases": [
            "cửa nam",
            "cua nam"
          ]
        },
        {
          "full_name": "Phường Lộc Vượng",
          "short_name": "Lộc Vượng",
          "type": "Phường",
          "aliases": [
            "lộc vượng",
            "loc vuong"
          ]
        },
        {
          "full_name": "Phường Lộc Hạ",
          "short_name": "Lộc Hạ",
          "type": "Phường",
          "aliases": [
            "lộc hạ",
            "loc ha"
          ]
        }
      ]
    },
    "merged_mapping": {
      "Bà Triệu": "Phường Vị Hoàng",
      "Trần Tế Xương": "Phường Vị Xuyên"
    }
  },
  "Thanh Hóa": {
    "aliases": [
      "thanh hóa",
      "thanh hoa",
      "tp thanh hóa",
      "sầm sơn",
      "sam son",
      "bỉm sơn"
    ],
    "districts": {
      "TP Thanh Hóa": [
        {
          "full_name": "Phường Ba Đình",
          "short_name": "Ba Đình",
          "type": "Phường",
          "aliases": [
            "ba đình",
            "ba dinh"
          ]
        },
        {
          "full_name": "Phường Lam Sơn",
          "short_name": "Lam Sơn",
          "type": "Phường",
          "aliases": [
            "lam sơn",
            "lam son"
          ]
        },
        {
          "full_name": "Phường Ngọc Trạo",
          "short_name": "Ngọc Trạo",
          "type": "Phường",
          "aliases": [
            "ngọc trạo",
            "ngoc trao"
          ]
        },
        {
          "full_name": "Phường Điện Biên",
          "short_name": "Điện Biên",
          "type": "Phường",
          "aliases": [
            "điện biên",
            "dien bien"
          ]
        },
        {
          "full_name": "Phường Đông Thọ",
          "short_name": "Đông Thọ",
          "type": "Phường",
          "aliases": [
            "đông thọ",
            "dong tho"
          ]
        },
        {
          "full_name": "Phường Đông Sơn",
          "short_name": "Đông Sơn",
          "type": "Phường",
          "aliases": [
            "đông sơn",
            "dong son"
          ]
        },
        {
          "full_name": "Phường Đông Vệ",
          "short_name": "Đông Vệ",
          "type": "Phường",
          "aliases": [
            "đông vệ",
            "dong ve"
          ]
        },
        {
          "full_name": "Phường Tân Sơn",
          "short_name": "Tân Sơn",
          "type": "Phường",
          "aliases": [
            "tân sơn",
            "tan son"
          ]
        }
      ],
      "TP Sầm Sơn": [
        {
          "full_name": "Phường Trường Sơn",
          "short_name": "Trường Sơn",
          "type": "Phường",
          "aliases": [
            "trường sơn",
            "truong son"
          ]
        },
        {
          "full_name": "Phường Bắc Sơn",
          "short_name": "Bắc Sơn",
          "type": "Phường",
          "aliases": [
            "bắc sơn",
            "bac son"
          ]
        },
        {
          "full_name": "Phường Trung Sơn",
          "short_name": "Trung Sơn",
          "type": "Phường",
          "aliases": [
            "trung sơn",
            "trung son"
          ]
        },
        {
          "full_name": "Phường Quảng Cư",
          "short_name": "Quảng Cư",
          "type": "Phường",
          "aliases": [
            "quảng cư",
            "quang cu"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Bình Thuận": {
    "aliases": [
      "bình thuận",
      "binh thuan",
      "phan thiết",
      "phan thiet",
      "la gi"
    ],
    "districts": {
      "Phan Thiết": [
        {
          "full_name": "Phường Mũi Né",
          "short_name": "Mũi Né",
          "type": "Phường",
          "aliases": [
            "mũi né",
            "mui ne"
          ]
        },
        {
          "full_name": "Phường Hàm Tiến",
          "short_name": "Hàm Tiến",
          "type": "Phường",
          "aliases": [
            "hàm tiến",
            "ham tien"
          ]
        },
        {
          "full_name": "Phường Phú Hài",
          "short_name": "Phú Hài",
          "type": "Phường",
          "aliases": [
            "phú hài",
            "phu hai"
          ]
        },
        {
          "full_name": "Phường Phú Thủy",
          "short_name": "Phú Thủy",
          "type": "Phường",
          "aliases": [
            "phú thủy",
            "phu thuy"
          ]
        },
        {
          "full_name": "Phường Phú Tài",
          "short_name": "Phú Tài",
          "type": "Phường",
          "aliases": [
            "phú tài",
            "phu tai"
          ]
        },
        {
          "full_name": "Phường Đức Nghĩa",
          "short_name": "Đức Nghĩa",
          "type": "Phường",
          "aliases": [
            "đức nghĩa",
            "duc nghia"
          ]
        },
        {
          "full_name": "Phường Đức Thắng",
          "short_name": "Đức Thắng",
          "type": "Phường",
          "aliases": [
            "đức thắng",
            "duc thang"
          ]
        },
        {
          "full_name": "Phường Lạc Đạo",
          "short_name": "Lạc Đạo",
          "type": "Phường",
          "aliases": [
            "lạc đạo",
            "lac dao"
          ]
        },
        {
          "full_name": "Phường Thanh Hải",
          "short_name": "Thanh Hải",
          "type": "Phường",
          "aliases": [
            "thanh hải",
            "thanh hai"
          ]
        }
      ]
    },
    "merged_mapping": {
      "Đức Long": "Phường Lạc Đạo"
    }
  },
  "Đồng Nai": {
    "aliases": [
      "đồng nai",
      "dong nai",
      "biên hòa",
      "bien hoa",
      "long khánh"
    ],
    "districts": {
      "Biên Hòa": [
        {
          "full_name": "Phường Quyết Thắng",
          "short_name": "Quyết Thắng",
          "type": "Phường",
          "aliases": [
            "quyết thắng",
            "quyet thang"
          ]
        },
        {
          "full_name": "Phường Thanh Bình",
          "short_name": "Thanh Bình",
          "type": "Phường",
          "aliases": [
            "thanh bình",
            "thanh binh"
          ]
        },
        {
          "full_name": "Phường Trung Dũng",
          "short_name": "Trung Dũng",
          "type": "Phường",
          "aliases": [
            "trung dũng",
            "trung dung"
          ]
        },
        {
          "full_name": "Phường Thống Nhất",
          "short_name": "Thống Nhất",
          "type": "Phường",
          "aliases": [
            "thống nhất",
            "thong nhat"
          ]
        },
        {
          "full_name": "Phường Tân Phong",
          "short_name": "Tân Phong",
          "type": "Phường",
          "aliases": [
            "tân phong",
            "tan phong"
          ]
        },
        {
          "full_name": "Phường Tân Tiến",
          "short_name": "Tân Tiến",
          "type": "Phường",
          "aliases": [
            "tân tiến",
            "tan tien"
          ]
        },
        {
          "full_name": "Phường Tam Hiệp",
          "short_name": "Tam Hiệp",
          "type": "Phường",
          "aliases": [
            "tam hiệp",
            "tam hiep"
          ]
        },
        {
          "full_name": "Phường Tam Hòa",
          "short_name": "Tam Hòa",
          "type": "Phường",
          "aliases": [
            "tam hòa",
            "tam hoa"
          ]
        },
        {
          "full_name": "Phường Tân Mai",
          "short_name": "Tân Mai",
          "type": "Phường",
          "aliases": [
            "tân mai",
            "tan mai"
          ]
        },
        {
          "full_name": "Phường Long Bình",
          "short_name": "Long Bình",
          "type": "Phường",
          "aliases": [
            "long bình",
            "long binh"
          ]
        },
        {
          "full_name": "Phường Long Bình Tân",
          "short_name": "Long Bình Tân",
          "type": "Phường",
          "aliases": [
            "long bình tân",
            "long binh tan"
          ]
        }
      ]
    },
    "merged_mapping": {
      "Hòa Bình": "Phường Quyết Thắng"
    }
  },
  "Ninh Bình": {
    "aliases": [
      "ninh bình",
      "ninh binh",
      "tp ninh bình",
      "hoa lư",
      "tam điệp"
    ],
    "districts": {
      "TP Ninh Bình": [
        {
          "full_name": "Phường Vân Giang",
          "short_name": "Vân Giang",
          "type": "Phường",
          "aliases": [
            "vân giang",
            "van giang"
          ]
        },
        {
          "full_name": "Phường Nam Thành",
          "short_name": "Nam Thành",
          "type": "Phường",
          "aliases": [
            "nam thành",
            "nam thanh"
          ]
        },
        {
          "full_name": "Phường Đông Thành",
          "short_name": "Đông Thành",
          "type": "Phường",
          "aliases": [
            "đông thành",
            "dong thanh"
          ]
        },
        {
          "full_name": "Phường Tân Thành",
          "short_name": "Tân Thành",
          "type": "Phường",
          "aliases": [
            "tân thành",
            "tan thanh"
          ]
        },
        {
          "full_name": "Phường Bích Đào",
          "short_name": "Bích Đào",
          "type": "Phường",
          "aliases": [
            "bích đào",
            "bich dao"
          ]
        },
        {
          "full_name": "Phường Phúc Thành",
          "short_name": "Phúc Thành",
          "type": "Phường",
          "aliases": [
            "phúc thành",
            "phuc thanh"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Thái Bình": {
    "aliases": [
      "thái bình",
      "thai binh",
      "tp thái bình"
    ],
    "districts": {
      "TP Thái Bình": [
        {
          "full_name": "Phường Lê Hồng Phong",
          "short_name": "Lê Hồng Phong",
          "type": "Phường",
          "aliases": [
            "lê hồng phong",
            "le hong phong"
          ]
        },
        {
          "full_name": "Phường Bồ Xuyên",
          "short_name": "Bồ Xuyên",
          "type": "Phường",
          "aliases": [
            "bồ xuyên",
            "bo xuyen"
          ]
        },
        {
          "full_name": "Phường Đề Thám",
          "short_name": "Đề Thám",
          "type": "Phường",
          "aliases": [
            "đề thám",
            "de tham"
          ]
        },
        {
          "full_name": "Phường Kế Dậu",
          "short_name": "Kế Dậu",
          "type": "Phường",
          "aliases": [
            "kế dậu",
            "ke dau"
          ]
        },
        {
          "full_name": "Phường Quang Trung",
          "short_name": "Quang Trung",
          "type": "Phường",
          "aliases": [
            "quang trung"
          ]
        },
        {
          "full_name": "Phường Trần Hưng Đạo",
          "short_name": "Trần Hưng Đạo",
          "type": "Phường",
          "aliases": [
            "trần hưng đạo",
            "tran hung dao"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Hưng Yên": {
    "aliases": [
      "hưng yên",
      "hung yen",
      "tp hưng yên",
      "mỹ hào",
      "văn giang",
      "ecopark"
    ],
    "districts": {
      "TP Hưng Yên": [
        {
          "full_name": "Phường Lê Lợi",
          "short_name": "Lê Lợi",
          "type": "Phường",
          "aliases": [
            "lê lợi",
            "le loi"
          ]
        },
        {
          "full_name": "Phường Hiến Nam",
          "short_name": "Hiến Nam",
          "type": "Phường",
          "aliases": [
            "hiến nam",
            "hien nam"
          ]
        },
        {
          "full_name": "Phường Lam Sơn",
          "short_name": "Lam Sơn",
          "type": "Phường",
          "aliases": [
            "lam sơn",
            "lam son"
          ]
        },
        {
          "full_name": "Phường Quang Trung",
          "short_name": "Quang Trung",
          "type": "Phường",
          "aliases": [
            "quang trung"
          ]
        },
        {
          "full_name": "Phường An Tảo",
          "short_name": "An Tảo",
          "type": "Phường",
          "aliases": [
            "an tảo",
            "an tao"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Phú Thọ": {
    "aliases": [
      "phú thọ",
      "phu tho",
      "việt trì",
      "viet tri"
    ],
    "districts": {
      "Việt Trì": [
        {
          "full_name": "Phường Gia Cẩm",
          "short_name": "Gia Cẩm",
          "type": "Phường",
          "aliases": [
            "gia cẩm",
            "gia cam"
          ]
        },
        {
          "full_name": "Phường Tiên Cát",
          "short_name": "Tiên Cát",
          "type": "Phường",
          "aliases": [
            "tiên cát",
            "tien cat"
          ]
        },
        {
          "full_name": "Phường Nông Trang",
          "short_name": "Nông Trang",
          "type": "Phường",
          "aliases": [
            "nông trang",
            "nong trang"
          ]
        },
        {
          "full_name": "Phường Tân Dân",
          "short_name": "Tân Dân",
          "type": "Phường",
          "aliases": [
            "tân dân",
            "tan dan"
          ]
        },
        {
          "full_name": "Phường Dữu Lâu",
          "short_name": "Dữu Lâu",
          "type": "Phường",
          "aliases": [
            "dữu lâu",
            "duu lau"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Vĩnh Phúc": {
    "aliases": [
      "vĩnh phúc",
      "vinh phuc",
      "vĩnh yên",
      "vinh yen",
      "phúc yên",
      "tam đảo"
    ],
    "districts": {
      "Vĩnh Yên": [
        {
          "full_name": "Phường Ngô Quyền",
          "short_name": "Ngô Quyền",
          "type": "Phường",
          "aliases": [
            "ngô quyền",
            "ngo quyen"
          ]
        },
        {
          "full_name": "Phường Liên Bảo",
          "short_name": "Liên Bảo",
          "type": "Phường",
          "aliases": [
            "liên bảo",
            "lien bao"
          ]
        },
        {
          "full_name": "Phường Tích Sơn",
          "short_name": "Tích Sơn",
          "type": "Phường",
          "aliases": [
            "tích sơn",
            "tich son"
          ]
        },
        {
          "full_name": "Phường Đống Đa",
          "short_name": "Đống Đa",
          "type": "Phường",
          "aliases": [
            "đống đa",
            "dong da"
          ]
        },
        {
          "full_name": "Phường Khai Quang",
          "short_name": "Khai Quang",
          "type": "Phường",
          "aliases": [
            "khai quang"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Thái Nguyên": {
    "aliases": [
      "thái nguyên",
      "thai nguyen",
      "tp thái nguyên",
      "sông công",
      "phổ yên"
    ],
    "districts": {
      "TP Thái Nguyên": [
        {
          "full_name": "Phường Phan Đình Phùng",
          "short_name": "Phan Đình Phùng",
          "type": "Phường",
          "aliases": [
            "phan đình phùng"
          ]
        },
        {
          "full_name": "Phường Hoàng Văn Thụ",
          "short_name": "Hoàng Văn Thụ",
          "type": "Phường",
          "aliases": [
            "hoàng văn thụ"
          ]
        },
        {
          "full_name": "Phường Trưng Vương",
          "short_name": "Trưng Vương",
          "type": "Phường",
          "aliases": [
            "trưng vương"
          ]
        },
        {
          "full_name": "Phường Quang Trung",
          "short_name": "Quang Trung",
          "type": "Phường",
          "aliases": [
            "quang trung"
          ]
        },
        {
          "full_name": "Phường Đồng Quang",
          "short_name": "Đồng Quang",
          "type": "Phường",
          "aliases": [
            "đồng quang"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Quảng Nam": {
    "aliases": [
      "quảng nam",
      "quang nam",
      "tam kỳ",
      "tam ky",
      "hội an",
      "hoi an"
    ],
    "districts": {
      "Hội An": [
        {
          "full_name": "Phường Minh An",
          "short_name": "Minh An",
          "type": "Phường",
          "aliases": [
            "minh an"
          ]
        },
        {
          "full_name": "Phường Cẩm Phô",
          "short_name": "Cẩm Phô",
          "type": "Phường",
          "aliases": [
            "cẩm phô",
            "cam pho"
          ]
        },
        {
          "full_name": "Phường Sơn Phong",
          "short_name": "Sơn Phong",
          "type": "Phường",
          "aliases": [
            "sơn phong",
            "son phong"
          ]
        },
        {
          "full_name": "Phường Cẩm An",
          "short_name": "Cẩm An",
          "type": "Phường",
          "aliases": [
            "cẩm an",
            "cam an"
          ]
        },
        {
          "full_name": "Phường Cửa Đại",
          "short_name": "Cửa Đại",
          "type": "Phường",
          "aliases": [
            "cửa đại",
            "cua dai"
          ]
        }
      ],
      "Tam Kỳ": [
        {
          "full_name": "Phường An Mỹ",
          "short_name": "An Mỹ",
          "type": "Phường",
          "aliases": [
            "an mỹ",
            "an my"
          ]
        },
        {
          "full_name": "Phường An Xuân",
          "short_name": "An Xuân",
          "type": "Phường",
          "aliases": [
            "an xuân",
            "an xuan"
          ]
        },
        {
          "full_name": "Phường Phước Hòa",
          "short_name": "Phước Hòa",
          "type": "Phường",
          "aliases": [
            "phước hòa",
            "phuoc hoa"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Quảng Bình": {
    "aliases": [
      "quảng bình",
      "quang binh",
      "đồng hới",
      "dong hoi",
      "ba đồn"
    ],
    "districts": {
      "Đồng Hới": [
        {
          "full_name": "Phường Hải Đình",
          "short_name": "Hải Đình",
          "type": "Phường",
          "aliases": [
            "hải đình",
            "hai dinh"
          ]
        },
        {
          "full_name": "Phường Đồng Mỹ",
          "short_name": "Đồng Mỹ",
          "type": "Phường",
          "aliases": [
            "đồng mỹ",
            "dong my"
          ]
        },
        {
          "full_name": "Phường Nam Lý",
          "short_name": "Nam Lý",
          "type": "Phường",
          "aliases": [
            "nam lý",
            "nam ly"
          ]
        },
        {
          "full_name": "Phường Bắc Lý",
          "short_name": "Bắc Lý",
          "type": "Phường",
          "aliases": [
            "bắc lý",
            "bac ly"
          ]
        },
        {
          "full_name": "Phường Đồng Phú",
          "short_name": "Đồng Phú",
          "type": "Phường",
          "aliases": [
            "đồng phú",
            "dong phu"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Quảng Trị": {
    "aliases": [
      "quảng trị",
      "quang tri",
      "đông hà",
      "dong ha",
      "tx quảng trị"
    ],
    "districts": {
      "Đông Hà": [
        {
          "full_name": "Phường 1",
          "short_name": "Phường 1",
          "type": "Phường",
          "aliases": [
            "phường 1"
          ]
        },
        {
          "full_name": "Phường 2",
          "short_name": "Phường 2",
          "type": "Phường",
          "aliases": [
            "phường 2"
          ]
        },
        {
          "full_name": "Phường 5",
          "short_name": "Phường 5",
          "type": "Phường",
          "aliases": [
            "phường 5"
          ]
        },
        {
          "full_name": "Phường Đông Lương",
          "short_name": "Đông Lương",
          "type": "Phường",
          "aliases": [
            "đông lương",
            "dong luong"
          ]
        },
        {
          "full_name": "Phường Đông Lễ",
          "short_name": "Đông Lễ",
          "type": "Phường",
          "aliases": [
            "đông lễ",
            "dong le"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Đắk Lắk": {
    "aliases": [
      "đắk lắk",
      "dak lak",
      "đắc lắc",
      "buôn ma thuột",
      "buon ma thuot"
    ],
    "districts": {
      "Buôn Ma Thuột": [
        {
          "full_name": "Phường Thắng Lợi",
          "short_name": "Thắng Lợi",
          "type": "Phường",
          "aliases": [
            "thắng lợi",
            "thang loi"
          ]
        },
        {
          "full_name": "Phường Thống Nhất",
          "short_name": "Thống Nhất",
          "type": "Phường",
          "aliases": [
            "thống nhất",
            "thong nhat"
          ]
        },
        {
          "full_name": "Phường Tân Lợi",
          "short_name": "Tân Lợi",
          "type": "Phường",
          "aliases": [
            "tân lợi",
            "tan loi"
          ]
        },
        {
          "full_name": "Phường Tân An",
          "short_name": "Tân An",
          "type": "Phường",
          "aliases": [
            "tân an",
            "tan an"
          ]
        },
        {
          "full_name": "Phường Tân Lập",
          "short_name": "Tân Lập",
          "type": "Phường",
          "aliases": [
            "tân lập",
            "tan lap"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Đắk Nông": {
    "aliases": [
      "đắk nông",
      "dak nong",
      "gia nghĩa",
      "gia nghia"
    ],
    "districts": {
      "Gia Nghĩa": [
        {
          "full_name": "Phường Nghĩa Đức",
          "short_name": "Nghĩa Đức",
          "type": "Phường",
          "aliases": [
            "nghĩa đức",
            "nghia duc"
          ]
        },
        {
          "full_name": "Phường Nghĩa Thành",
          "short_name": "Nghĩa Thành",
          "type": "Phường",
          "aliases": [
            "nghĩa thành",
            "nghia thanh"
          ]
        },
        {
          "full_name": "Phường Nghĩa Phú",
          "short_name": "Nghĩa Phú",
          "type": "Phường",
          "aliases": [
            "nghĩa phú",
            "nghia phu"
          ]
        },
        {
          "full_name": "Phường Nghĩa Tân",
          "short_name": "Nghĩa Tân",
          "type": "Phường",
          "aliases": [
            "nghĩa tân",
            "nghia tan"
          ]
        },
        {
          "full_name": "Phường Nghĩa Trung",
          "short_name": "Nghĩa Trung",
          "type": "Phường",
          "aliases": [
            "nghĩa trung",
            "nghia trung"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Gia Lai": {
    "aliases": [
      "gia lai",
      "pleiku",
      "tp pleiku"
    ],
    "districts": {
      "Pleiku": [
        {
          "full_name": "Phường Diên Hồng",
          "short_name": "Diên Hồng",
          "type": "Phường",
          "aliases": [
            "diên hồng",
            "dien hong"
          ]
        },
        {
          "full_name": "Phường Hoa Lư",
          "short_name": "Hoa Lư",
          "type": "Phường",
          "aliases": [
            "hoa lư",
            "hoa lu"
          ]
        },
        {
          "full_name": "Phường Tây Sơn",
          "short_name": "Tây Sơn",
          "type": "Phường",
          "aliases": [
            "tây sơn",
            "tay son"
          ]
        },
        {
          "full_name": "Phường Hội Phú",
          "short_name": "Hội Phú",
          "type": "Phường",
          "aliases": [
            "hội phú",
            "hoi phu"
          ]
        },
        {
          "full_name": "Phường Thống Nhất",
          "short_name": "Thống Nhất",
          "type": "Phường",
          "aliases": [
            "thống nhất",
            "thong nhat"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Long An": {
    "aliases": [
      "long an",
      "tân an",
      "tan an",
      "bến lức",
      "đức hòa"
    ],
    "districts": {
      "Tân An": [
        {
          "full_name": "Phường 1",
          "short_name": "Phường 1",
          "type": "Phường",
          "aliases": [
            "phường 1"
          ]
        },
        {
          "full_name": "Phường 2",
          "short_name": "Phường 2",
          "type": "Phường",
          "aliases": [
            "phường 2"
          ]
        },
        {
          "full_name": "Phường 3",
          "short_name": "Phường 3",
          "type": "Phường",
          "aliases": [
            "phường 3"
          ]
        },
        {
          "full_name": "Phường 4",
          "short_name": "Phường 4",
          "type": "Phường",
          "aliases": [
            "phường 4"
          ]
        },
        {
          "full_name": "Phường 5",
          "short_name": "Phường 5",
          "type": "Phường",
          "aliases": [
            "phường 5"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Tiền Giang": {
    "aliases": [
      "tiền giang",
      "tien giang",
      "mỹ tho",
      "my tho",
      "gò công"
    ],
    "districts": {
      "Mỹ Tho": [
        {
          "full_name": "Phường 1",
          "short_name": "Phường 1",
          "type": "Phường",
          "aliases": [
            "phường 1"
          ]
        },
        {
          "full_name": "Phường 2",
          "short_name": "Phường 2",
          "type": "Phường",
          "aliases": [
            "phường 2"
          ]
        },
        {
          "full_name": "Phường 4",
          "short_name": "Phường 4",
          "type": "Phường",
          "aliases": [
            "phường 4"
          ]
        },
        {
          "full_name": "Phường 5",
          "short_name": "Phường 5",
          "type": "Phường",
          "aliases": [
            "phường 5"
          ]
        },
        {
          "full_name": "Phường 7",
          "short_name": "Phường 7",
          "type": "Phường",
          "aliases": [
            "phường 7"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Bến Tre": {
    "aliases": [
      "bến tre",
      "ben tre",
      "tp bến tre"
    ],
    "districts": {
      "TP Bến Tre": [
        {
          "full_name": "Phường An Hội",
          "short_name": "An Hội",
          "type": "Phường",
          "aliases": [
            "an hội",
            "an hoi"
          ]
        },
        {
          "full_name": "Phường 4",
          "short_name": "Phường 4",
          "type": "Phường",
          "aliases": [
            "phường 4"
          ]
        },
        {
          "full_name": "Phường 5",
          "short_name": "Phường 5",
          "type": "Phường",
          "aliases": [
            "phường 5"
          ]
        },
        {
          "full_name": "Phường 6",
          "short_name": "Phường 6",
          "type": "Phường",
          "aliases": [
            "phường 6"
          ]
        },
        {
          "full_name": "Phường 7",
          "short_name": "Phường 7",
          "type": "Phường",
          "aliases": [
            "phường 7"
          ]
        },
        {
          "full_name": "Phường 8",
          "short_name": "Phường 8",
          "type": "Phường",
          "aliases": [
            "phường 8"
          ]
        }
      ]
    },
    "merged_mapping": {
      "Phường 1": "Phường An Hội",
      "Phường 2": "Phường An Hội",
      "Phường 3": "Phường An Hội"
    }
  },
  "Vĩnh Long": {
    "aliases": [
      "vĩnh long",
      "vinh long",
      "tp vĩnh long",
      "bình minh"
    ],
    "districts": {
      "TP Vĩnh Long": [
        {
          "full_name": "Phường 1",
          "short_name": "Phường 1",
          "type": "Phường",
          "aliases": [
            "phường 1"
          ]
        },
        {
          "full_name": "Phường 2",
          "short_name": "Phường 2",
          "type": "Phường",
          "aliases": [
            "phường 2"
          ]
        },
        {
          "full_name": "Phường 3",
          "short_name": "Phường 3",
          "type": "Phường",
          "aliases": [
            "phường 3"
          ]
        },
        {
          "full_name": "Phường 4",
          "short_name": "Phường 4",
          "type": "Phường",
          "aliases": [
            "phường 4"
          ]
        },
        {
          "full_name": "Phường 9",
          "short_name": "Phường 9",
          "type": "Phường",
          "aliases": [
            "phường 9"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Lào Cai": {
    "aliases": [
      "lào cai",
      "lao cai",
      "tp lào cai",
      "sa pa",
      "sapa"
    ],
    "districts": {
      "TP Lào Cai": [
        {
          "full_name": "Phường Kim Tân",
          "short_name": "Kim Tân",
          "type": "Phường",
          "aliases": [
            "kim tân",
            "kim tan"
          ]
        },
        {
          "full_name": "Phường Cốc Lếu",
          "short_name": "Cốc Lếu",
          "type": "Phường",
          "aliases": [
            "cốc lếu",
            "coc leu"
          ]
        },
        {
          "full_name": "Phường Duyên Hải",
          "short_name": "Duyên Hải",
          "type": "Phường",
          "aliases": [
            "duyên hải",
            "duyen hai"
          ]
        },
        {
          "full_name": "Phường Bắc Cường",
          "short_name": "Bắc Cường",
          "type": "Phường",
          "aliases": [
            "bắc cường",
            "bac cuong"
          ]
        },
        {
          "full_name": "Phường Nam Cường",
          "short_name": "Nam Cường",
          "type": "Phường",
          "aliases": [
            "nam cường",
            "nam cuong"
          ]
        }
      ],
      "TX Sa Pa": [
        {
          "full_name": "Phường Sa Pa",
          "short_name": "Sa Pa",
          "type": "Phường",
          "aliases": [
            "sa pa",
            "sapa"
          ]
        },
        {
          "full_name": "Phường Cầu Mây",
          "short_name": "Cầu Mây",
          "type": "Phường",
          "aliases": [
            "cầu mây",
            "cau may"
          ]
        },
        {
          "full_name": "Phường Hàm Rồng",
          "short_name": "Hàm Rồng",
          "type": "Phường",
          "aliases": [
            "hàm rồng",
            "ham rong"
          ]
        },
        {
          "full_name": "Phường Phan Si Păng",
          "short_name": "Phan Si Păng",
          "type": "Phường",
          "aliases": [
            "phan si păng",
            "fansipan"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Tuyên Quang": {
    "aliases": [
      "tuyên quang",
      "tuyen quang",
      "tp tuyên quang"
    ],
    "districts": {
      "TP Tuyên Quang": [
        {
          "full_name": "Phường Phan Thiết",
          "short_name": "Phan Thiết",
          "type": "Phường",
          "aliases": [
            "phan thiết",
            "phan thiet"
          ]
        },
        {
          "full_name": "Phường Minh Xuân",
          "short_name": "Minh Xuân",
          "type": "Phường",
          "aliases": [
            "minh xuân",
            "minh xuan"
          ]
        },
        {
          "full_name": "Phường Tân Quang",
          "short_name": "Tân Quang",
          "type": "Phường",
          "aliases": [
            "tân quang",
            "tan quang"
          ]
        },
        {
          "full_name": "Phường Tân Hà",
          "short_name": "Tân Hà",
          "type": "Phường",
          "aliases": [
            "tân hà",
            "tan ha"
          ]
        },
        {
          "full_name": "Phường Ỷ La",
          "short_name": "Ỷ La",
          "type": "Phường",
          "aliases": [
            "ỷ la",
            "y la"
          ]
        }
      ]
    },
    "merged_mapping": {}
  },
  "Sơn La": {
    "aliases": [
      "sơn la",
      "son la",
      "tp sơn la",
      "mộc châu",
      "moc chau"
    ],
    "districts": {
      "TP Sơn La": [
        {
          "full_name": "Phường Tô Hiệu",
          "short_name": "Tô Hiệu",
          "type": "Phường",
          "aliases": [
            "tô hiệu",
            "to hieu"
          ]
        },
        {
          "full_name": "Phường Quyết Thắng",
          "short_name": "Quyết Thắng",
          "type": "Phường",
          "aliases": [
            "quyết thắng",
            "quyet thang"
          ]
        },
        {
          "full_name": "Phường Quyết Tâm",
          "short_name": "Quyết Tâm",
          "type": "Phường",
          "aliases": [
            "quyết tâm",
            "quyet tam"
          ]
        },
        {
          "full_name": "Phường Chiềng Cơi",
          "short_name": "Chiềng Cơi",
          "type": "Phường",
          "aliases": [
            "chiềng cơi",
            "chieng coi"
          ]
        },
        {
          "full_name": "Phường Chiềng Sinh",
          "short_name": "Chiềng Sinh",
          "type": "Phường",
          "aliases": [
            "chiềng sinh",
            "chieng sinh"
          ]
        }
      ],
      "Mộc Châu": [
        {
          "full_name": "Thị trấn Mộc Châu",
          "short_name": "Mộc Châu",
          "type": "Thị trấn",
          "aliases": [
            "thị trấn mộc châu",
            "tt mộc châu",
            "moc chau"
          ]
        },
        {
          "full_name": "Thị trấn Nông trường Mộc Châu",
          "short_name": "Nông trường Mộc Châu",
          "type": "Thị trấn",
          "aliases": [
            "nông trường mộc châu",
            "tt nt mộc châu"
          ]
        }
      ]
    },
    "merged_mapping": {}
  }
};

if (typeof window !== 'undefined') {
  window.VIETNAM_WARDS_34_DATA = VIETNAM_WARDS_34_DATA;
}
if (typeof globalThis !== 'undefined') {
  globalThis.VIETNAM_WARDS_34_DATA = VIETNAM_WARDS_34_DATA;
}

