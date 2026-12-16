export interface VietnameseExercise {
  id: string;
  category: 'han_viet' | 'loi_dung_tu' | 'mach_lac' | 'trich_dan';
  unitId: number;
  sgkPage: string;
  prompt: string;
  contextSentence: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface VietnameseModuleMeta {
  id: 'han_viet' | 'loi_dung_tu' | 'mach_lac' | 'trich_dan';
  unitId: number;
  title: string;
  sgkPages: string;
  theoryPoints: string[];
  commonMistakes: string[];
}

export const VIETNAMESE_MODULES: VietnameseModuleMeta[] = [
  {
    id: 'han_viet',
    unitId: 1,
    title: 'Bài 1: Sử dụng từ Hán Việt',
    sgkPages: 'SGK trang 29–30',
    theoryPoints: [
      'Từ Hán Việt giúp tạo sắc thái trang trọng, cổ kính, khái quát cao (rất giàu sức gợi trong Tản Viên từ Phán sự lục và Chữ người tử tù).',
      'Cần phân biệt rõ yếu tố Hán Việt đồng âm nhưng khác nghĩa (ví dụ: "bảo" trong bảo vệ vs bảo vật; "thiên" trong thiên lương vs thiên niên kỉ).',
      'Tránh lạm dụng từ Hán Việt khi diễn đạt đời thường gây cầu kì, thiếu tự nhiên hoặc dùng sai ngữ cảnh.',
    ],
    commonMistakes: [
      'Nhầm nghĩa từ Hán Việt gần âm (như "yếu điểm" vs "điểm yếu", "cứu cánh" vs "cứu giúp").',
      'Lặp nghĩa giữa từ thuần Việt và yếu tố Hán Việt (ví dụ: "bộ phận cơ quan", "độc nhất duy nhất").',
    ],
  },
  {
    id: 'loi_dung_tu',
    unitId: 2,
    title: 'Bài 2: Lỗi dùng từ, lỗi về trật tự từ và cách sửa',
    sgkPages: 'SGK trang 59–61',
    theoryPoints: [
      'Lỗi dùng từ thường gặp: lặp từ không có dụng ý nghệ thuật, dùng từ không đúng nghĩa, sai phong cách hoặc kết hợp từ thiếu logic.',
      'Trật tự từ trong tiếng Việt quyết định trực tiếp đến nghĩa của câu và sắc thái nhấn mạnh (ví dụ: đảo ngữ trong thơ có dụng ý thẩm mĩ khác với sắp xếp lộn xộn trong văn nghị luận).',
      'Khi sửa lỗi, cần đọc to câu văn để kiểm tra tính chính xác, ngắn gọn và mạch cảm xúc.',
    ],
    commonMistakes: [
      'Lặp từ nối hoặc động từ liên tiếp trong cùng một câu văn bình thơ.',
      'Đặt bổ ngữ hoặc định ngữ sai vị trí gây hiểu nhầm đối tượng miêu tả.',
    ],
  },
  {
    id: 'mach_lac',
    unitId: 3,
    title: 'Bài 3: Lỗi về mạch lạc và liên kết trong đoạn văn, văn bản',
    sgkPages: 'SGK trang 84–86',
    theoryPoints: [
      'Mạch lạc là sự thống nhất về chủ đề và trình tự triển khai hợp lí giữa các câu, các đoạn trong văn bản nghị luận.',
      'Liên kết hình thức sử dụng các phép lặp, thế, nối, liên tưởng để kết nối chặt chẽ các câu.',
      'Lỗi thường gặp: lạc chủ đề, thiếu hụt ý chuyển tiếp, dùng quan hệ từ sai logic nhân quả – tương phản.',
    ],
    commonMistakes: [
      'Đưa dẫn chứng không ăn nhập với câu chủ đề của đoạn văn.',
      'Dùng từ nối "tuy nhiên", "vì vậy", "do đó" sai quan hệ logic giữa hai vế câu.',
    ],
  },
  {
    id: 'trich_dan',
    unitId: 4,
    title: 'Bài 4: Sử dụng trích dẫn, cước chú và dấu tỉnh lược',
    sgkPages: 'SGK trang 111–113',
    theoryPoints: [
      'Trích dẫn trực tiếp phải đặt nguyên văn trong ngoặc kép ("...") và ghi rõ nguồn xuất xứ; trích dẫn gián tiếp diễn đạt lại ý bằng lời của mình nhưng vẫn phải ghi nguồn.',
      'Cước chú (footnote) đặt ở chân trang hoặc cuối mục để giải thích thuật ngữ, từ cổ hoặc dẫn nguồn tài liệu tham khảo.',
      'Dấu tỉnh lược [...] dùng để báo hiệu người viết đã lược bớt một phần không cần thiết trong câu trích nguyên văn mà không làm sai lệch ý tác giả.',
    ],
    commonMistakes: [
      'Chép nguyên văn câu trong SGK hoặc tài liệu nghiên cứu nhưng quên ngoặc kép và quên ghi nguồn.',
      'Tự ý bỏ chữ giữa đoạn trích mà không đặt dấu [...] gây sai lệch nguyên bản.',
    ],
  },
];

export const VIETNAMESE_EXERCISES: VietnameseExercise[] = [
  // --- HÁN VIỆT (5 câu) ---
  {
    id: 'vn-hv-1',
    category: 'han_viet',
    unitId: 1,
    sgkPage: 'SGK tr. 29',
    prompt: 'Trong Chữ người tử tù, cụm từ "biệt nhỡn liên tài" có nghĩa chuẩn xác nhất là gì?',
    contextSentence: 'Viên quản ngục có tấm lòng biệt nhỡn liên tài trước khí phách của Huấn Cao.',
    options: [
      'Ánh mắt phân biệt giàu nghèo trong chốn quan trường',
      'Cái nhìn đặc biệt, trân trọng và yêu quý người có tài',
      'Ánh mắt lạnh lùng của người coi ngục trước phạm nhân',
      'Tài viết chữ nhanh và mạnh mẽ bằng bút lông',
    ],
    correctIndex: 1,
    explanation: '"Biệt nhỡn" là cái nhìn đặc biệt khác thường, "liên tài" là yêu mến, trân trọng người tài hoa (SGK tr. 24, 29).',
  },
  {
    id: 'vn-hv-2',
    category: 'han_viet',
    unitId: 1,
    sgkPage: 'SGK tr. 29–30',
    prompt: 'Câu văn nào dưới đây mắc lỗi dùng sai nghĩa từ Hán Việt?',
    contextSentence: 'Hãy chọn câu mắc lỗi để chỉnh sửa lại cho đúng chuẩn tiếng Việt.',
    options: [
      'Huấn Cao giữ gìn thiên lương trong sáng đến giây phút cuối cùng.',
      'Ngô Tử Văn là một kẻ sĩ khẳng khái, cương trực, không sợ cường quyền.',
      'Yếu điểm lớn nhất của bài viết này là thiếu dẫn chứng cụ thể từ SGK.',
      'Cảnh cho chữ mang sắc thái cổ kính và trang trọng hiếm có.',
    ],
    correctIndex: 2,
    explanation: '"Yếu điểm" nghĩa là điểm quan trọng, cốt yếu (không phải điểm yếu/nhược điểm). Ở câu này phải sửa thành "Nhược điểm" hoặc "Điểm yếu".',
  },
  {
    id: 'vn-hv-3',
    category: 'han_viet',
    unitId: 1,
    sgkPage: 'SGK tr. 29',
    prompt: 'Từ "thiên lương" trong lời khuyên của Huấn Cao đối với viên quản ngục có nghĩa là gì?',
    contextSentence: 'Ở đây khó giữ thiên lương cho lành vững và rồi cũng đến nhem nhuốc mất cái đời lương thiện đi.',
    options: [
      'Bản tính tốt đẹp, lương thiện vốn có của con người',
      'Bổng lộc mà triều đình ban cho quan coi ngục',
      'Ánh sáng chiếu rọi từ bầu trời xuống nhà tù',
      'Nghệ thuật viết chữ vuông tươi tắn trên lụa trắng',
    ],
    correctIndex: 0,
    explanation: '"Thiên" (trời sinh/tự nhiên) + "lương" (tốt đẹp, lành mạnh) → "thiên lương" chỉ bản tính lương thiện tự nhiên của con người.',
  },
  {
    id: 'vn-hv-4',
    category: 'han_viet',
    unitId: 1,
    sgkPage: 'SGK tr. 30',
    prompt: 'Trong Tản Viên từ Phán sự lục, từ "cương trực" khắc họa phẩm chất nào của Ngô Tử Văn?',
    contextSentence: 'Chàng là người khẳng khái, nóng nảy, thấy sự tà gian thì không thể chịu được.',
    options: [
      'Nhu nhược, dễ thỏa hiệp với cái xấu',
      'Cứng cỏi, thẳng thắn, bảo vệ lẽ phải đến cùng',
      'Giỏi tính toán mưu kế để cầu danh lợi',
      'Trầm lặng, xa lánh việc đời',
    ],
    correctIndex: 1,
    explanation: '"Cương" (cứng cỏi) + "trực" (ngay thẳng) → phẩm chất tiêu biểu của kẻ sĩ trọng chính nghĩa.',
  },
  {
    id: 'vn-hv-5',
    category: 'han_viet',
    unitId: 1,
    sgkPage: 'SGK tr. 30',
    prompt: 'Sửa lỗi thừa/lặp yếu tố Hán Việt trong câu: "Đây là cảnh tượng độc nhất vô nhị duy nhất trong lịch sử văn học."',
    contextSentence: 'Chọn phương án sửa ngắn gọn, chuẩn xác nhất.',
    options: [
      'Giữ nguyên vì càng lặp càng nhấn mạnh ý nghĩa.',
      'Bỏ "duy nhất" vì "độc nhất vô nhị" đã mang nghĩa có một không hai.',
      'Đổi "cảnh tượng" thành "hiện tượng độc nhất".',
      'Thay "lịch sử văn học" bằng "văn chương cổ xưa".',
    ],
    correctIndex: 1,
    explanation: '"Độc nhất vô nhị" đã có nghĩa là duy nhất, không có cái thứ hai; thêm "duy nhất" tạo lỗi lặp nghĩa.',
  },

  // --- LỖI DÙNG TỪ & TRẬT TỰ TỪ (5 câu) ---
  {
    id: 'vn-dt-1',
    category: 'loi_dung_tu',
    unitId: 2,
    sgkPage: 'SGK tr. 59',
    prompt: 'Xác định lỗi trong câu: "Bài thơ Mùa xuân chín đã miêu tả bức tranh mùa xuân thật đẹp và rất đẹp."',
    contextSentence: 'Học sinh viết nháp V1 khi phân tích khổ 1 bài thơ Mùa xuân chín.',
    options: [
      'Lỗi lặp từ đơn điệu, thiếu cụ thể và sắc thái gợi tả',
      'Lỗi sai quy cách trích dẫn cước chú',
      'Lỗi dùng từ Hán Việt sai ngữ cảnh',
      'Câu hoàn toàn chuẩn xác, không cần chỉnh sửa',
    ],
    correctIndex: 0,
    explanation: 'Lặp từ "đẹp" không có dụng ý tu từ làm câu văn nghèo nàn; nên thay bằng những từ giàu sức gợi như "tươi mới, rạo rực sức sống".',
  },
  {
    id: 'vn-dt-2',
    category: 'loi_dung_tu',
    unitId: 2,
    sgkPage: 'SGK tr. 60',
    prompt: 'Câu văn nào sắp xếp trật tự từ hợp lí và rõ nghĩa nhất khi giới thiệu thơ hai-cư?',
    contextSentence: 'Chọn phương án đúng trật tự tiếng Việt.',
    options: [
      'Ba-sô là nhà thơ nổi tiếng rất của Nhật Bản về thể loại hai-cư.',
      'Ba-sô là nhà thơ hai-cư rất nổi tiếng của Nhật Bản.',
      'Của Nhật Bản nhà thơ nổi tiếng rất là Ba-sô về hai-cư.',
      'Thơ hai-cư rất Ba-sô nổi tiếng là nhà thơ Nhật Bản.',
    ],
    correctIndex: 1,
    explanation: 'Trong tiếng Việt, phó từ mức độ "rất" đứng trước tính từ "nổi tiếng" và cụm định ngữ đặt sau danh từ trung tâm "nhà thơ hai-cư".',
  },
  {
    id: 'vn-dt-3',
    category: 'loi_dung_tu',
    unitId: 2,
    sgkPage: 'SGK tr. 60',
    prompt: 'Phát hiện lỗi dùng từ không phù hợp phong cách trong câu nghị luận văn học sau:',
    contextSentence: '"Đỗ Phủ viết bài Thu hứng siêu đỉnh, khiến người đọc nghe xong cực kì trầm cảm."',
    options: [
      'Thiếu dấu phẩy giữa hai vế câu',
      'Dùng khẩu ngữ mạng ("siêu đỉnh") và sai sắc thái từ ("trầm cảm") trong bài nghị luận',
      'Nhầm tác giả bài thơ Thu hứng',
      'Sai trật tự chủ ngữ và vị ngữ',
    ],
    correctIndex: 1,
    explanation: 'Bài nghị luận cần ngôn ngữ chuẩn mực, trang nhã; nên sửa thành "đạt đến độ hàm súc bậc thầy, gợi nỗi niềm bi tráng và thương cảm sâu xa".',
  },
  {
    id: 'vn-dt-4',
    category: 'loi_dung_tu',
    unitId: 2,
    sgkPage: 'SGK tr. 61',
    prompt: 'Trong thơ Hàn Mặc Tử, vì sao cách dùng từ "tiếng ca vắt vẻo" KHÔNG phải là lỗi dùng từ?',
    contextSentence: '"Tiếng ca vắt vẻo lưng chừng núi / Hổn hển như lời của nước mây."',
    options: [
      'Vì đó là phép ẩn dụ chuyển đổi cảm giác giàu sáng tạo nghệ thuật, biến âm thanh thành đường nét hữu hình',
      'Vì nhà thơ viết nhầm động từ chỉ âm thanh',
      'Vì quy luật bắt buộc của thơ thất ngôn Đường luật',
      'Vì đây là từ địa phương chỉ giọng hát',
    ],
    correctIndex: 0,
    explanation: 'Cần phân biệt lỗi dùng từ với sáng tạo tu từ trong thơ ca: "vắt vẻo" hữu hình hóa tiếng hát trên sườn đồi đầy gợi cảm.',
  },
  {
    id: 'vn-dt-5',
    category: 'loi_dung_tu',
    unitId: 2,
    sgkPage: 'SGK tr. 60',
    prompt: 'Sửa câu sai trật tự từ: "Học sinh lớp 10A8 vừa hoàn thành bài phân tích rất sâu sắc bài thơ Thu hứng."',
    contextSentence: 'Chọn câu diễn đạt mạch lạc nhất.',
    options: [
      'Học sinh lớp 10A8 vừa hoàn thành bài phân tích rất sâu sắc về bài thơ Thu hứng.',
      'Bài thơ Thu hứng vừa sâu sắc phân tích học sinh lớp 10A8.',
      'Học sinh rất sâu sắc lớp 10A8 hoàn thành Thu hứng.',
      'Hoàn thành bài thơ Thu hứng lớp 10A8 bài phân tích rất sâu sắc.',
    ],
    correctIndex: 0,
    explanation: 'Thêm quan hệ từ "về" và giữ đúng cụm danh từ "bài phân tích rất sâu sắc về bài thơ Thu hứng" giúp câu rõ cấu trúc.',
  },

  // --- MẠCH LẠC & LIÊN KẾT (5 câu) ---
  {
    id: 'vn-ml-1',
    category: 'mach_lac',
    unitId: 3,
    sgkPage: 'SGK tr. 84',
    prompt: 'Phát hiện lỗi liên kết logic trong đoạn văn nghị luận sau:',
    contextSentence: '"Thân Nhân Trung khẳng định hiền tài có vai trò quyết định vận mệnh quốc gia. Tuy nhiên, triều đình xưa luôn dựng bia tiến sĩ để tôn vinh người tài."',
    options: [
      'Dùng sai từ nối "Tuy nhiên" (quan hệ tương phản) trong khi hai câu có quan hệ nhân quả – tiếp nối',
      'Lỗi chính tả tên tác giả Thân Nhân Trung',
      'Câu thứ nhất quá ngắn so với câu thứ hai',
      'Không có lỗi nào về mạch lạc và liên kết',
    ],
    correctIndex: 0,
    explanation: 'Hai câu có quan hệ nguyên nhân – hệ quả, cần thay "Tuy nhiên" bằng "Vì vậy" hoặc "Chính vì thế".',
  },
  {
    id: 'vn-ml-2',
    category: 'mach_lac',
    unitId: 3,
    sgkPage: 'SGK tr. 85',
    prompt: 'Câu nào bị lạc chủ đề trong đoạn văn bàn về lòng đồng cảm (Phong Tử Khải)?',
    contextSentence: '(1) Đồng cảm giúp con người thấu hiểu nỗi đau và niềm vui của tha nhân. (2) Nghệ sĩ nhờ có tấm lòng đồng cảm mới thổi hồn vào tác phẩm. (3) Mùa hè năm nay trời Đắk Lắk có nhiều cơn mưa rào bất chợt. (4) Vì vậy, rèn luyện lòng đồng cảm giúp cuộc sống học đường ấm áp hơn.',
    options: ['Câu (1)', 'Câu (2)', 'Câu (3)', 'Câu (4)'],
    correctIndex: 2,
    explanation: 'Câu (3) nói về thời tiết, hoàn toàn tách rời chủ đề "lòng đồng cảm" của cả đoạn văn → lỗi lạc mạch lạc.',
  },
  {
    id: 'vn-ml-3',
    category: 'mach_lac',
    unitId: 3,
    sgkPage: 'SGK tr. 85',
    prompt: 'Phép liên kết nào được sử dụng nổi bật trong hai câu: "Lê Đạt coi chữ nghĩa là thước đo tài năng thi sĩ. Nhà thơ ấy cả đời bền bỉ lao động ngôn từ."?',
    contextSentence: 'Xác định phép liên kết giữa "Lê Đạt" và "Nhà thơ ấy".',
    options: ['Phép thế', 'Phép nối bằng quan hệ từ tương phản', 'Phép tỉnh lược', 'Phép đối thanh điệu'],
    correctIndex: 0,
    explanation: 'Cụm từ "Nhà thơ ấy" thay thế cho "Lê Đạt" ở câu trước, tránh lặp từ nhàm chán và giữ chặt mạch liên kết.',
  },
  {
    id: 'vn-ml-4',
    category: 'mach_lac',
    unitId: 3,
    sgkPage: 'SGK tr. 86',
    prompt: 'Để nối luận điểm 1 (Tác hại của việc lệ thuộc AI) sang luận điểm 2 (Giải pháp sử dụng AI có trách nhiệm), từ nối nào mạch lạc nhất?',
    contextSentence: 'Chọn phương tiện chuyển đoạn chuẩn xác cho bài văn nghị luận xã hội.',
    options: [
      'Nhìn chung thì thế thôi,',
      'Từ những hệ lụy nêu trên, điều quan trọng không phải là chối bỏ công nghệ mà là xây dựng cách dùng AI có trách nhiệm.',
      'Ngoài ra, tôi rất thích đọc truyện ngắn Nguyễn Tuân.',
      'Tóm lại, mọi người hãy ngừng sử dụng điện thoại ngay lập tức.',
    ],
    correctIndex: 1,
    explanation: 'Câu chuyển đoạn tóm gọn ý cũ ("Từ những hệ lụy nêu trên") và mở trực tiếp sang luận điểm giải pháp mới.',
  },
  {
    id: 'vn-ml-5',
    category: 'mach_lac',
    unitId: 3,
    sgkPage: 'SGK tr. 85',
    prompt: 'Điều kiện cốt lõi để một đoạn văn nghị luận đạt được tính mạch lạc là gì?',
    contextSentence: 'Ôn tập lí thuyết Thực hành tiếng Việt Bài 3.',
    options: [
      'Viết càng dài càng tốt, mỗi câu dài trên 40 chữ',
      'Mọi câu cùng hướng về một chủ đề thống nhất và sắp xếp theo trình tự logic hợp lí',
      'Dùng càng nhiều từ Hán Việt càng tốt',
      'Chỉ sử dụng câu hỏi tu từ trong toàn bộ đoạn văn',
    ],
    correctIndex: 1,
    explanation: 'Tính mạch lạc đòi hỏi sự thống nhất chủ đề (không lạc đề) và tính liên tục, hợp lí trong trình tự lập luận.',
  },

  // --- TRÍCH DẪN, CƯỚC CHÚ, DẤU TỈNH LƯỢC (5 câu) ---
  {
    id: 'vn-td-1',
    category: 'trich_dan',
    unitId: 4,
    sgkPage: 'SGK tr. 111',
    prompt: 'Trong báo cáo nghiên cứu về sử thi Đăm Săn, cách trích dẫn trực tiếp nào dưới đây đúng quy cách?',
    contextSentence: 'Học sinh trích một nhận định từ SGK Ngữ văn 10 Tập 1.',
    options: [
      'Chép nguyên câu không để ngoặc kép và không ghi trang sách.',
      'Đặt nguyên văn phần trích trong dấu ngoặc kép ("...") và ghi rõ tên tài liệu, số trang trong ngoặc hoặc cước chú.',
      'Thay đổi vài từ trong nguyên văn nhưng vẫn đặt dấu ngoặc kép.',
      'Ghi chung chung "theo mạng Internet" ở cuối bài.',
    ],
    correctIndex: 1,
    explanation: 'Trích dẫn trực tiếp bắt buộc giữ nguyên văn trong ngoặc kép và chú dẫn nguồn rõ ràng, trung thực (SGK tr. 111).',
  },
  {
    id: 'vn-td-2',
    category: 'trich_dan',
    unitId: 4,
    sgkPage: 'SGK tr. 112',
    prompt: 'Dấu […] trong một đoạn trích nghiên cứu có tác dụng gì?',
    contextSentence: '"Héc-to lừng lẫy mũ trụ sáng loáng [...] bế con lên tay và cầu khẩn thần Dớt."',
    options: [
      'Báo hiệu câu trích bị lỗi đánh máy',
      'Đánh dấu phần văn bản đã được lược bớt so với nguyên bản nhưng vẫn giữ đúng tinh thần câu gốc',
      'Báo hiệu người viết tự sáng tác thêm lời thoại',
      'Thay thế cho dấu chấm hết câu',
    ],
    correctIndex: 1,
    explanation: 'Dấu tỉnh lược […] (hoặc (...)) cho người đọc biết có đoạn bị lược bỏ để trích dẫn gọn trọng tâm mà vẫn tôn trọng nguyên văn.',
  },
  {
    id: 'vn-td-3',
    category: 'trich_dan',
    unitId: 4,
    sgkPage: 'SGK tr. 112',
    prompt: 'Cước chú (chú thích ở chân trang) thường được dùng trong trường hợp nào sau đây?',
    contextSentence: 'Khi viết báo cáo nghiên cứu về văn hóa nhà dài Ê-đê Đắk Lắk.',
    options: [
      'Giải thích thuật ngữ văn hóa địa phương (như "khan", "gian Gah", "ghế Kpan") hoặc dẫn chi tiết nguồn tài liệu',
      'Viết thay cho phần kết luận của bài báo cáo',
      'Ghi lời cảm ơn bạn bè trong lớp',
      'Lặp lại toàn bộ phần mở đầu báo cáo',
    ],
    correctIndex: 0,
    explanation: 'Cước chú giúp giải thích thuật ngữ chuyên môn/văn hóa và cung cấp xuất xứ tài liệu mà không làm đứt mạch văn chính.',
  },
  {
    id: 'vn-td-4',
    category: 'trich_dan',
    unitId: 4,
    sgkPage: 'SGK tr. 113',
    prompt: 'Phân biệt trích dẫn trực tiếp và trích dẫn gián tiếp:',
    contextSentence: 'Chọn phát biểu chính xác theo chuẩn học thuật SGK Ngữ văn 10.',
    options: [
      'Trích dẫn gián tiếp không cần ghi nguồn tài liệu.',
      'Trích dẫn gián tiếp diễn đạt lại ý bằng lời của người viết, không dùng ngoặc kép nhưng vẫn phải ghi rõ nguồn.',
      'Trích dẫn trực tiếp được phép tự ý sửa từ ngữ cho ngắn gọn mà không dùng dấu […].',
      'Cả hai hình thức đều không cần danh mục tài liệu tham khảo.',
    ],
    correctIndex: 1,
    explanation: 'Dù trích dẫn trực tiếp hay gián tiếp, nguyên tắc trung thực học thuật đều yêu cầu nêu rõ nguồn trích dẫn.',
  },
  {
    id: 'vn-td-5',
    category: 'trich_dan',
    unitId: 4,
    sgkPage: 'SGK tr. 113',
    prompt: 'Khi sử dụng thông tin từ AI trong quá trình tìm hiểu bài học, nguyên tắc nào đúng với tinh thần 4 Không – 3 Bắt buộc?',
    contextSentence: 'Áp dụng quy chuẩn trích dẫn vào thực tế học tập số.',
    options: [
      'Ghi nguyên câu trả lời của AI như một nguồn nghiên cứu khoa học chính thống.',
      'Đối chiếu kiểm chứng lại bằng SGK hoặc tài liệu bảo tàng/nghiên cứu uy tín, chỉ trích dẫn nguồn đã kiểm chứng.',
      'Không cần kiểm tra số trang vì AI luôn nhớ chính xác.',
      'Sao chép đoạn văn AI viết để nộp làm báo cáo nghiên cứu.',
    ],
    correctIndex: 1,
    explanation: 'AI chỉ là công cụ gợi mở; mọi dẫn chứng và trích dẫn trong báo cáo học sinh phải được kiểm chứng từ SGK và tài liệu tin cậy.',
  },
];
