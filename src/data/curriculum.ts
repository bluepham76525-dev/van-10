export interface LiteraryWork {
  id: string;
  unitId: number;
  title: string;
  author: string;
  genre: string;
  sgkPages: string;
  isPracticeReading?: boolean;
  objectives: string[];
  warmup: string;
  knowledge: string[];
  authorWorkIntro: string;
  beforeReading: string[];
  duringReading: string[];
  afterReading: string[];
  mindmapBranches: Array<{ label: string; items: string[] }>;
  experienceActivity: string;
  practiceTask: string;
  readWriteConnection: string;
  applicationTask: string;
  relatedSceneId?: string;
  relatedCharacterIds?: string[];
}

export interface CurriculumUnit {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  sgkRange: string;
  accentHex: string;
  coverImage: string;
  portalColor: string;
  vietnameseTopic: {
    id: 'han_viet' | 'loi_dung_tu' | 'mach_lac' | 'trich_dan';
    title: string;
    summary: string;
    sgkPages: string;
  } | null;
  writingPrompt: string;
  speakingTopic: string;
  works: LiteraryWork[];
}

export const CURRICULUM_UNITS: CurriculumUnit[] = [
  {
    id: 1,
    code: 'BÀI 1',
    title: 'Sức hấp dẫn của truyện kể',
    subtitle: 'Từ thần thoại khai thiên lập địa đến truyện truyền kì và truyện ngắn hiện đại',
    sgkRange: 'SGK trang 9–42',
    accentHex: '#8C3B2B',
    portalColor: '#D97736',
    coverImage: '/src/assets/images/unit1_truyen_ke_1797437691080.jpg',
    vietnameseTopic: {
      id: 'han_viet',
      title: 'Sử dụng từ Hán Việt',
      summary: 'Hiểu đúng nghĩa yếu tố Hán Việt, sắc thái trang trọng/cổ kính và tránh lạm dụng hoặc dùng sai ngữ cảnh.',
      sgkPages: 'Trang 29–30',
    },
    writingPrompt: 'Viết văn bản nghị luận phân tích, đánh giá chủ đề và những nét đặc sắc về nghệ thuật của một tác phẩm truyện kể đã học ở Bài 1.',
    speakingTopic: 'Giới thiệu, đánh giá về nội dung và nghệ thuật của một tác phẩm truyện (Tản Viên từ Phán sự lục hoặc Chữ người tử tù).',
    works: [
      {
        id: 'u1-than-thoai',
        unitId: 1,
        title: 'Truyện về các vị thần sáng tạo thế giới',
        author: 'Thần thoại Việt Nam (dân gian)',
        genre: 'Thần thoại suy nguyên',
        sgkPages: 'Trang 11–14',
        objectives: [
          'Nhận biết đặc trưng không gian, thời gian phiếm chỉ và nhân vật thần linh trong thần thoại suy nguyên.',
          'Phân tích cách người xưa lí giải sự hình thành trời đất, sấm sét và gió qua Thần Trụ Trời, Thần Sét, Thần Gió.',
        ],
        warmup: 'Nếu không có khoa học hiện đại, con người thuở sơ khai đã tưởng tượng thế nào về sự phân tách giữa trời và đất?',
        knowledge: [
          'Thần thoại là thể loại truyện kể dân gian sớm nhất, kể về các vị thần sáng tạo tự nhiên và văn hóa.',
          'Thời gian thần thoại mang tính cổ sơ, không xác định; không gian mang tầm vóc vũ trụ bao la.',
        ],
        authorWorkIntro: 'Chùm ba truyện Thần Trụ Trời, Thần Sét, Thần Gió tiêu biểu cho tư duy nguyên thủy giàu sức tưởng tượng bay bổng của cư dân Việt cổ.',
        beforeReading: [
          'Quan sát tên ba vị thần và dự đoán hiện tượng tự nhiên tương ứng.',
          'Xác định vai trò của trí tưởng tượng trong thần thoại.',
        ],
        duringReading: [
          'Chú ý vóc dáng khổng lồ và hành động đắp cột chống trời của Thần Trụ Trời.',
          'Ghi nhận tính cách nóng nảy của Thần Sét và sự kì dị, vô hình của Thần Gió.',
        ],
        afterReading: [
          'Vì sao sau khi nâng trời lên cao, Thần Trụ Trời lại tự tay phá cột đá đi?',
          'Các chi tiết về "cột chống trời", "lưỡi tầm sét", "túi gió" phản ánh khát vọng gì của người xưa?',
        ],
        mindmapBranches: [
          { label: 'Thần Trụ Trời', items: ['Đào đất đá đắp cột', 'Đẩy vòm trời lên cao', 'Phá cột tạo núi đồi, biển hồ'] },
          { label: 'Thần Sét', items: ['Tính tình nóng nảy', 'Búa đá Thiên Lôi', 'Giấc ngủ mùa đông'] },
          { label: 'Thần Gió', items: ['Không có đầu', 'Chiếc quạt màu nhiệm', 'Câu chuyện con Thần Gió'] },
        ],
        experienceActivity: 'Khám phá không gian 3D Thần Trụ Trời dựng cột chống trời và đặt câu hỏi với nhân vật AI.',
        practiceTask: 'Lập bảng so sánh ngoại hình, công cụ và nhiệm vụ của ba vị thần.',
        readWriteConnection: 'Viết đoạn văn (khoảng 150 chữ) nêu cảm nhận về sức hấp dẫn của yếu tố kì ảo trong một truyện thần thoại.',
        applicationTask: 'Vẽ sơ đồ tư duy A3 so sánh thần thoại sáng tạo thế giới Việt Nam với một thần thoại thế giới em biết.',
        relatedSceneId: 'than_tru_troi',
        relatedCharacterIds: ['than-tru-troi'],
      },
      {
        id: 'u1-ngo-tu-van',
        unitId: 1,
        title: 'Tản Viên từ Phán sự lục (Chuyện chức Phán sự đền Tản Viên)',
        author: 'Nguyễn Dữ',
        genre: 'Truyện truyền kì (Truyền kì mạn lục)',
        sgkPages: 'Trang 15–21',
        objectives: [
          'Phân tích nhân vật Ngô Tử Văn – hình tượng trí thức cương trực, dám đấu tranh vì công lí.',
          'Đánh giá vai trò của yếu tố kì ảo (Minh ti, Thổ Công, Diêm Vương) trong việc phản ánh hiện thực xã hội.',
        ],
        warmup: 'Đứng trước cái ác đang hoành hành, theo em điều gì giúp một người bình thường giữ được bản lĩnh thẳng thắn?',
        knowledge: [
          'Truyện truyền kì kết hợp chặt chẽ giữa yếu tố hiện thực và yếu tố kì ảo.',
          'Lời bình cuối truyện thể hiện trực tiếp quan điểm đạo đức, thái độ của tác giả trung đại.',
        ],
        authorWorkIntro: 'Nguyễn Dữ (thế kỉ XVI) là tác giả kiệt tác Truyền kì mạn lục bằng chữ Hán. Truyện ngợi ca khí phách kẻ sĩ nước Việt qua hành động đốt đền tà của Ngô Tử Văn.',
        beforeReading: [
          'Đọc chú thích về "Phán sự", "Minh ti", "đền Tản Viên".',
          'Dự đoán xung đột xảy ra khi Tử Văn đốt ngôi đền của hồn ma tướng giặc phương Bắc.',
        ],
        duringReading: [
          'Theo dõi lời đối đáp giữa Tử Văn với hồn ma họ Thôi và Thổ Công.',
          'Ghi chú diễn biến phiên tòa xử án tại Minh ti (SGK trang 17–19).',
        ],
        afterReading: [
          'Hành động đốt đền của Ngô Tử Văn là liều lĩnh hay dũng cảm vì dân? Nêu dẫn chứng SGK.',
          'Phân tích diễn biến phiên tòa dưới Minh ti và ý nghĩa chi tiết Diêm Vương cho sai người đến đền Tản Viên chứng thực.',
          'Nêu ý nghĩa lời bình của Nguyễn Dữ ở cuối truyện.',
        ],
        mindmapBranches: [
          { label: 'Ngô Tử Văn', items: ['Khẳng khái, nóng nảy', 'Tắm gội sạch sẽ trước khi đốt đền', 'Không khuất phục trước quỷ dữ'] },
          { label: 'Phiên tòa Minh ti', items: ['Tố cáo của hồn ma họ Thôi', 'Bằng chứng từ Thổ Công & đền Tản Viên', 'Công lí được thực thi'] },
          { label: 'Giá trị nghệ thuật', items: ['Kì ảo đan xen hiện thực', 'Cốt truyện kịch tính', 'Lời bình sắc sảo'] },
        ],
        experienceActivity: 'Tham gia Phiên tòa Minh ti 3D: thu thập bằng chứng, nhập vai Ngô Tử Văn / Diêm Vương / Thổ Công và tranh luận.',
        practiceTask: 'Sắp xếp 6 sự kiện chính của cốt truyện và chỉ ra bước ngoặt quyết định.',
        readWriteConnection: 'Viết đoạn văn phân tích bản lĩnh của Ngô Tử Văn trong cảnh đối chất trước Diêm Vương.',
        applicationTask: 'Liên hệ thái độ trước cái xấu, tin giả và sự bất công trong đời sống học đường hiện nay.',
        relatedSceneId: 'phien_toa_minh_ti',
        relatedCharacterIds: ['ngo-tu-van', 'diem-vuong'],
      },
      {
        id: 'u1-chu-nguoi-tu-tu',
        unitId: 1,
        title: 'Chữ người tử tù',
        author: 'Nguyễn Tuân',
        genre: 'Truyện ngắn hiện đại (Vang bóng một thời)',
        sgkPages: 'Trang 22–28',
        objectives: [
          'Phân tích tình huống truyện độc đáo và nghệ thuật tương phản đỉnh cao trong cảnh cho chữ.',
          'Cảm nhận vẻ đẹp tài hoa, khí phách và thiên lương của Huấn Cao cùng tấm lòng "biệt nhỡn liên tài" của viên quản ngục.',
        ],
        warmup: 'Theo em, cái đẹp và lương thiện có thể tồn tại và tỏa sáng ngay trong hoàn cảnh tăm tối nhất không?',
        knowledge: [
          'Tình huống truyện là sự kiện đặc biệt làm bộc lộ sâu sắc tính cách nhân vật và tư tưởng tác phẩm.',
          'Bút pháp lãng mạn kết hợp thủ pháp tương phản ánh sáng – bóng tối, cao quý – nhơ bẩn.',
        ],
        authorWorkIntro: 'Nguyễn Tuân (1910–1987) là bậc thầy ngôn từ. Chữ người tử tù (1939) ca ngợi chiến thắng của ánh sáng, cái đẹp và thiên lương trong chốn ngục tù tăm tối.',
        beforeReading: [
          'Tìm hiểu nghệ thuật thư pháp chữ Hán và ý nghĩa câu "biệt nhỡn liên tài".',
          'Chú ý mối quan hệ đối nghịch về địa vị xã hội giữa tử tù và quản ngục.',
        ],
        duringReading: [
          'Theo dõi sự chuyển biến thái độ của Huấn Cao từ khinh bạc sang cảm phục tấm lòng viên quản ngục.',
          'Dừng lại thật kĩ ở cảnh cho chữ trong buồng giam (SGK trang 25–26): ánh đuốc, tấm lụa trắng, cổ đeo gông, chân vướng xiềng.',
        ],
        afterReading: [
          'Vì sao nói cảnh cho chữ là "một cảnh tượng xưa nay chưa từng có"?',
          'Phân tích sự đảo lộn vị thế giữa Huấn Cao và viên quản ngục trong đêm cuối cùng.',
          'Lời khuyên của Huấn Cao ở cuối truyện gửi gắm triết lí nghệ thuật gì của Nguyễn Tuân?',
        ],
        mindmapBranches: [
          { label: 'Huấn Cao', items: ['Tài viết chữ vuông tươi tắn', 'Khí phách hiên ngang', 'Thiên lương trong sáng'] },
          { label: 'Viên quản ngục', items: ['Thanh âm trong trẻo giữa cặn bã', 'Sở nguyện xin chữ', 'Bái lĩnh lời khuyên'] },
          { label: 'Cảnh cho chữ (tr. 25–26)', items: ['Buồng tối, tường ẩm, mạng nhện', 'Ánh đuốc đỏ rực – lụa trắng tinh', 'Cái đẹp cứu rỗi thiên lương'] },
        ],
        experienceActivity: 'Bước vào Không gian 3D Cảnh cho chữ: tương tác 5 điểm (ánh đuốc, tấm lụa, nghiên mực, Huấn Cao, quản ngục) và xem hoạt cảnh 3 góc nhìn.',
        practiceTask: 'Xác định ngôi kể, điểm nhìn trần thuật và các từ Hán Việt tạo sắc thái cổ kính.',
        readWriteConnection: 'Viết đoạn văn nghị luận phân tích giá trị nghệ thuật tương phản trong cảnh cho chữ.',
        applicationTask: 'Ghi nhật kí đọc sách viết tay về một chi tiết làm em xúc động nhất trong tác phẩm.',
        relatedSceneId: 'chu_nguoi_tu_tu',
        relatedCharacterIds: ['huan-cao', 'vien-quan-nguc', 'thay-tho-lai'],
      },
      {
        id: 'u1-te-de',
        unitId: 1,
        title: 'Thực hành đọc: Tê-dê',
        author: 'Thần thoại Hy Lạp (Ê-đi Ha-min-tơn kể)',
        genre: 'Thần thoại anh hùng',
        sgkPages: 'Trang 40–42',
        isPracticeReading: true,
        objectives: [
          'Vận dụng kĩ năng đọc truyện kể đã học để tự phân tích hình tượng người anh hùng Tê-dê.',
          'So sánh nhân vật thần thoại sáng tạo thế giới với nhân vật anh hùng thần thoại.',
        ],
        warmup: 'Điều gì làm nên phẩm chất của một người anh hùng trong thần thoại Hy Lạp?',
        knowledge: ['Thần thoại anh hùng đề cao trí tuệ, lòng quả cảm và khát vọng bảo vệ cộng đồng của con người.'],
        authorWorkIntro: 'Văn bản trích từ tập Thần thoại của Ê-đi Ha-min-tơn, kể về hành trình Tê-dê vượt thử thách, tiến vào Mê cung diệt quái vật Mi-nô-tơ.',
        beforeReading: ['Ôn lại các đặc điểm cốt truyện, người kể chuyện và nhân vật của Bài 1.'],
        duringReading: ['Ghi lại các thử thách trên hành trình của Tê-dê và vai trò cuộn chỉ của công chúa A-ri-át.'],
        afterReading: ['Chỉ ra những phẩm chất nổi bật của Tê-dê và ý nghĩa chi tiết cánh buồm đen.'],
        mindmapBranches: [
          { label: 'Hành trình thử thách', items: ['Nhấc tảng đá tìm kiếm và dép', 'Tiến vào Mê cung', 'Diệt Mi-nô-tơ cứu thanh niên A-ten'] },
          { label: 'Phẩm chất anh hùng', items: ['Dũng cảm, công bằng', 'Gắn bó với nhân dân', 'Bi kịch cánh buồm đen'] },
        ],
        experienceActivity: 'Khám phá không gian 3D Mê cung Tê-dê và giải mã cuộn chỉ dẫn đường.',
        practiceTask: 'Tự hoàn thành phiếu đọc hiểu thực hành đọc trong hồ sơ cá nhân.',
        readWriteConnection: 'Viết đoạn văn ngắn so sánh lòng dũng cảm của Tê-dê và Ngô Tử Văn.',
        applicationTask: 'Thảo luận nhóm về trách nhiệm của người lãnh đạo với cộng đồng.',
        relatedSceneId: 'te_de',
      },
    ],
  },
  {
    id: 2,
    code: 'BÀI 2',
    title: 'Vẻ đẹp của thơ ca',
    subtitle: 'Âm vang ngôn từ, hình ảnh gợi cảm và chiều sâu cảm xúc của thơ phương Đông và Thơ mới',
    sgkRange: 'SGK trang 43–71',
    accentHex: '#2A6B52',
    portalColor: '#2E8B67',
    coverImage: '/src/assets/images/unit2_tho_ca_1797437690447.jpg',
    vietnameseTopic: {
      id: 'loi_dung_tu',
      title: 'Lỗi dùng từ, lỗi về trật tự từ và cách sửa',
      summary: 'Nhận diện lỗi lặp từ, dùng từ không đúng nghĩa/phong cách, sắp xếp sai trật tự từ và rèn kĩ năng diễn đạt chính xác.',
      sgkPages: 'Trang 59–61',
    },
    writingPrompt: 'Viết văn bản nghị luận phân tích, đánh giá một tác phẩm thơ (chủ đề và những nét đặc sắc về hình thức nghệ thuật).',
    speakingTopic: 'Giới thiệu, đánh giá về nội dung và nghệ thuật của một tác phẩm thơ (Thu hứng hoặc Mùa xuân chín).',
    works: [
      {
        id: 'u2-hai-cu',
        unitId: 2,
        title: 'Chùm thơ hai-cư Nhật Bản',
        author: 'Ma-sư-ô Ba-sô, Y-ô-sa Bu-sôn, Cô-ba-y-a-si Ít-sa',
        genre: 'Thơ hai-cư (Haiku)',
        sgkPages: 'Trang 45–47',
        objectives: [
          'Nhận biết đặc trưng cô đọng (5–7–5 âm tiết), quý ngữ (kigo) và khoảng trống gợi liên tưởng trong thơ hai-cư.',
          'Trân trọng cách cảm nhận đa dạng, không áp đặt một cách hiểu duy nhất đối với hình tượng thơ.',
        ],
        warmup: 'Chỉ trong 3 dòng ngắn ngủi khoảng 17 âm tiết, một bài thơ có thể gợi mở điều gì về thiên nhiên và lòng người?',
        knowledge: [
          'Thơ hai-cư Nhật Bản cực kì hàm súc, thường chứa quý ngữ chỉ mùa và ghi lại một khoảnh khắc trực giác.',
          'Ý nghĩa bài thơ mở ra ở khoảng lặng giữa các hình ảnh, đòi hỏi người đọc đồng sáng tạo.',
        ],
        authorWorkIntro: 'Chùm ba bài thơ của Ba-sô (cánh quạ chiều thu), Bu-sôn (hoa mơ trắng) và Ít-sa (con ốc nhỏ trèo núi Phú Sĩ) mang vẻ đẹp tĩnh tại, giàu suy tưởng.',
        beforeReading: ['Chú ý hình ảnh trung tâm và từ chỉ mùa trong từng bài thơ.'],
        duringReading: ['Đọc chậm, lắng nghe nhịp ngắt và tưởng tượng bức tranh màu sắc – đường nét.'],
        afterReading: [
          'Phân tích tương phản kích thước và màu sắc trong bài thơ của Ba-sô và Ít-sa.',
          'Hãy nêu cách cảm nhận riêng của em về hình ảnh con ốc nhỏ trèo núi Phú Sĩ.',
        ],
        mindmapBranches: [
          { label: 'Đặc trưng hai-cư', items: ['Thể 5–7–5 âm tiết', 'Quý ngữ chỉ mùa', 'Tính hàm súc, đa nghĩa'] },
          { label: 'Ba khoảnh khắc', items: ['Cánh quạ – cành khô – chiều thu', 'Sương khói – hoa mơ', 'Con ốc nhỏ – núi Phú Sĩ'] },
        ],
        experienceActivity: 'Bước vào Không gian 3D vườn thu Nhật Bản và so sánh tranh học sinh tự vẽ với cảm nhận thơ.',
        practiceTask: 'Ghi âm giọng đọc diễn cảm chùm thơ hai-cư và thử sáng tác một bài thơ 3 dòng.',
        readWriteConnection: 'Viết đoạn văn chia sẻ ấn tượng cá nhân về một hình ảnh trong chùm thơ hai-cư.',
        applicationTask: 'Tạo thẻ cảm xúc thơ ca cho khoảnh khắc thiên nhiên nơi em sống ở Đắk Lắk.',
        relatedSceneId: 'tho_hai_cu',
      },
      {
        id: 'u2-thu-hung',
        unitId: 2,
        title: 'Thu hứng (Cảm xúc mùa thu – bài 1)',
        author: 'Đỗ Phủ',
        genre: 'Thơ thất ngôn bát cú Đường luật',
        sgkPages: 'Trang 48–50',
        objectives: [
          'Nhận biết niêm, luật, đối, vần, nhịp và bút pháp tả cảnh ngụ tình trong thơ Đường luật.',
          'Cảm nhận bức tranh mùa thu hùng vĩ, bi tráng nơi đất khách và nỗi lòng đau đáu hướng về quê hương của Đỗ Phủ.',
        ],
        warmup: 'Mùa thu thường gợi những sắc thái cảm xúc nào trong thơ cổ điển phương Đông?',
        knowledge: [
          'Thất ngôn bát cú Đường luật gồm 4 phần: Đề – Thực – Luận – Kết, đối chỉnh ở hai cặp câu Thực và Luận.',
          'Mối quan hệ giữa cảnh thu và tình thu (tả cảnh ngụ tình).',
        ],
        authorWorkIntro: 'Đỗ Phủ (712–770) là "Thi thánh" đời Đường. Bài thơ viết năm 766 tại Quỳ Châu khi nhà thơ sống lưu lạc sau loạn An Sử.',
        beforeReading: ['Đối chiếu bản phiên âm, dịch nghĩa và dịch thơ để không mất các từ khóa giàu sức gợi.'],
        duringReading: ['Quan sát điểm nhìn thay đổi từ cao xuống thấp, từ cảnh rộng sang lòng người cô lẻ.'],
        afterReading: [
          'Bốn câu đầu dựng nên bức tranh thu ở Quỳ Châu với không khí và chuyển động như thế nào?',
          'Hình ảnh "khóm cúc", "con thuyền", "tiếng chày đập áo" ở bốn câu sau gợi nỗi niềm gì?',
        ],
        mindmapBranches: [
          { label: '4 câu đầu (Cảnh thu)', items: ['Ngọc lộ – rừng phong tiêu điều', 'Sóng vọt lưng trời – mây sa mặt đất', 'Khí thu dữ dội, u buồn'] },
          { label: '4 câu sau (Tình thu)', items: ['Khóm cúc hai lần nở lệ', 'Con thuyền cột chặt lòng cố hương', 'Tiếng chày đập áo chiều hôm'] },
        ],
        experienceActivity: 'Khám phá cảnh mùa thu 3D Quỳ Châu với rừng phong, sương trắng, sóng Trường Giang và tiếng chày chiều.',
        practiceTask: 'Phân tích phép đối và gieo vần trong bản phiên âm chữ Hán.',
        readWriteConnection: 'Viết đoạn văn phân tích sự thống nhất giữa cảnh và tình trong Thu hứng.',
        applicationTask: 'Ghi âm giọng đọc diễn cảm bản phiên âm và bản dịch thơ.',
        relatedSceneId: 'thu_hung',
      },
      {
        id: 'u2-mua-xuan-chin',
        unitId: 2,
        title: 'Mùa xuân chín',
        author: 'Hàn Mặc Tử',
        genre: 'Thơ mới (thất ngôn hiện đại)',
        sgkPages: 'Trang 51–54',
        objectives: [
          'Phân tích cấu tứ, ngôn từ mới mẻ, hình ảnh giàu nhạc điệu và sắc màu trong Mùa xuân chín.',
          'Cảm nhận tình yêu thiết tha cuộc sống trần thế và niềm bâng khuâng trước sự trôi chảy của thời gian.',
        ],
        warmup: 'Từ "chín" trong "Mùa xuân chín" gợi cho em liên tưởng tới trạng thái, màu sắc và cảm giác nào?',
        knowledge: [
          'Cấu tứ là cách triển khai mạch cảm xúc và tổ chức hình ảnh độc đáo của bài thơ.',
          'Ẩn dụ chuyển đổi cảm giác ("nắng mới", "xuân chín", "tiếng ca vắt vẻo") làm giàu sức gợi.',
        ],
        authorWorkIntro: 'Hàn Mặc Tử (1912–1940) là hồn thơ tài hoa, độc đáo của phong trào Thơ mới. Mùa xuân chín (tập Đau thương) chan chứa ánh sáng, sức sống đồng quê và nỗi nhớ thương dịu ngọt.',
        beforeReading: ['Lắng nghe nhịp điệu 4/3 và 2/2/3 linh hoạt qua 4 khổ thơ.'],
        duringReading: ['Gạch chân các từ láy (lấm tấm, sột soạt, bâng khuâng, vắt vẻo, hổn hển) và hình ảnh nắng xuân.'],
        afterReading: [
          'Bức tranh thiên nhiên và con người làng quê hiện lên ở độ "chín" ra sao qua hai khổ đầu?',
          'Vì sao ở khổ thơ cuối, người khách xa lại "bâng khuâng" nhớ về hình ảnh cô gái gánh thóc dọc bờ sông trắng?',
        ],
        mindmapBranches: [
          { label: 'Thiên nhiên xuân chín', items: ['Làn nắng ửng – khói mơ tan', 'Mái nhà tranh lấm tấm vàng', 'Bóng xuân sang trên giàn thiên lí'] },
          { label: 'Âm thanh & Con người', items: ['Sóng cỏ xanh tươi gợn tới trời', 'Tiếng ca vắt vẻo trên đồi', 'Khách xa bâng khuâng nhớ làng'] },
        ],
        experienceActivity: 'Dạo bước trong Không gian làng quê 3D Mùa xuân chín: đồi cỏ xanh, mái nhà tranh, nắng xuân và công cụ phân tích vần nhịp.',
        practiceTask: 'Sử dụng công cụ khám phá vần, nhịp, hình ảnh và ghi âm giọng đọc diễn cảm.',
        readWriteConnection: 'Viết bài văn phân tích vẻ đẹp ngôn từ và mạch cảm xúc của bài thơ Mùa xuân chín.',
        applicationTask: 'Tự vẽ tranh minh họa khổ thơ em thích nhất và viết lời bình ngắn.',
        relatedSceneId: 'mua_xuan_chin',
      },
      {
        id: 'u2-tieng-thu',
        unitId: 2,
        title: 'Bản hoà âm ngôn từ trong Tiếng thu của Lưu Trọng Lư',
        author: 'Chu Văn Sơn',
        genre: 'Văn bản nghị luận văn học (phê bình thơ)',
        sgkPages: 'Trang 55–58',
        objectives: [
          'Nhận biết cách tác giả phân tích nhạc tính, thanh điệu, hình ảnh trong một bài thơ.',
          'Học tập cách viết nghị luận phân tích tác phẩm thơ giàu sức thuyết phục và tinh tế.',
        ],
        warmup: 'Âm thanh và thanh điệu (bằng – trắc) góp phần tạo nên hồn thơ như thế nào?',
        knowledge: ['Văn bản phê bình thơ kết hợp phân tích cấu trúc ngôn từ với rung động thẩm mĩ của người đọc.'],
        authorWorkIntro: 'Nhà phê bình Chu Văn Sơn đã giải mã tinh tế sức quyến rũ âm nhạc của bài thơ Tiếng thu (Lưu Trọng Lư) qua nhịp điệu, vần, thanh bằng – trắc và hình tượng con nai vàng.',
        beforeReading: ['Đọc lại toàn văn bài thơ Tiếng thu của Lưu Trọng Lư được trích dẫn trong văn bản.'],
        duringReading: ['Chú ý các luận điểm chính Chu Văn Sơn triển khai về "tiếng thu" và "nhạc điệu".'],
        afterReading: ['Tác giả đã chỉ ra vai trò của thanh bằng, thanh trắc và điệp khúc như thế nào?'],
        mindmapBranches: [
          { label: 'Luận điểm phê bình', items: ['Tiếng thu là tiếng của trời đất và lòng người', 'Bản hòa âm thanh bằng – trắc', 'Hình tượng con nai vàng ngơ ngác'] },
        ],
        experienceActivity: 'Khám phá rừng thu minh họa và bản đồ cảm xúc thơ ca.',
        practiceTask: 'Xác định luận đề và hệ thống luận điểm trong văn bản của Chu Văn Sơn.',
        readWriteConnection: 'Học cách phân tích tín hiệu ngôn từ để áp dụng vào bài viết nghị luận thơ.',
        applicationTask: 'Thực hành sửa lỗi dùng từ và trật tự từ trên đoạn văn bình thơ của chính mình.',
      },
      {
        id: 'u2-canh-dong',
        unitId: 2,
        title: 'Thực hành đọc: Cánh đồng',
        author: 'Ngân Hoa',
        genre: 'Thơ tự do hiện đại',
        sgkPages: 'Trang 70–71',
        isPracticeReading: true,
        objectives: ['Tự vận dụng kĩ năng khám phá hình ảnh, cảm xúc và cấu tứ thơ tự do.'],
        warmup: 'Hình ảnh cánh đồng gợi cho em kí ức nào về quê hương và sự gắn bó của con người?',
        knowledge: ['Thơ tự do không gò bó số tiếng, tạo nhạc điệu từ nhịp cảm xúc và sự lặp lại hình ảnh.'],
        authorWorkIntro: 'Bài thơ Cánh đồng của Ngân Hoa mang giọng điệu tâm tình sâu lắng về sự hòa hợp giữa con người với thiên nhiên và đất đai.',
        beforeReading: ['Chú ý mạch liên tưởng nối liền các khổ thơ tự do.'],
        duringReading: ['Tìm những hình ảnh thiên nhiên gắn với tâm trạng nhân vật trữ tình.'],
        afterReading: ['Nêu cảm nhận riêng của em về thông điệp bài thơ; tôn trọng nhiều cách hiểu hợp lí.'],
        mindmapBranches: [
          { label: 'Hình tượng cánh đồng', items: ['Không gian kí ức và sự sống', 'Mạch cảm xúc tự do, tha thiết'] },
        ],
        experienceActivity: 'Ghi chép nhật kí đọc sách và chia sẻ trên Câu lạc bộ đọc sách.',
        practiceTask: 'Hoàn thành câu hỏi tự đánh giá Bài 2.',
        readWriteConnection: 'Viết đoạn văn nêu cảm nhận về một hình ảnh thơ em yêu thích trong Cánh đồng.',
        applicationTask: 'Đọc diễn cảm trước nhóm học tập.',
      },
    ],
  },
  {
    id: 3,
    code: 'BÀI 3',
    title: 'Nghệ thuật thuyết phục trong văn nghị luận',
    subtitle: 'Sức mạnh của luận đề, lí lẽ, bằng chứng và tư duy phản biện có trách nhiệm',
    sgkRange: 'SGK trang 72–96',
    accentHex: '#7A5424',
    portalColor: '#C89B3C',
    coverImage: '/src/assets/images/unit3_nghi_luan_1797437691876.jpg',
    vietnameseTopic: {
      id: 'mach_lac',
      title: 'Lỗi về mạch lạc và liên kết trong đoạn văn, văn bản',
      summary: 'Phát hiện lỗi lạc chủ đề, đứt mạch lập luận, thiếu phương tiện liên kết hoặc dùng phép nối sai logic và cách chỉnh sửa.',
      sgkPages: 'Trang 84–86',
    },
    writingPrompt: 'Viết bài luận thuyết phục người khác từ bỏ một thói quen hay một quan niệm (ví dụ: thói quen lệ thuộc vào điện thoại/AI chưa kiểm chứng).',
    speakingTopic: 'Thảo luận về một vấn đề xã hội có những ý kiến khác nhau (Sử dụng điện thoại thông minh và AI có trách nhiệm ở tuổi học sinh).',
    works: [
      {
        id: 'u3-hien-tai',
        unitId: 3,
        title: 'Hiền tài là nguyên khí của quốc gia',
        author: 'Thân Nhân Trung',
        genre: 'Văn bia – Nghị luận trung đại',
        sgkPages: 'Trang 74–77',
        objectives: [
          'Phân tích kết cấu chặt chẽ, luận đề trung tâm và sức thuyết phục của bài kí đề danh tiến sĩ.',
          'Nhận thức truyền thống tôn sư trọng đạo, quý trọng nhân tài của dân tộc Việt Nam.',
        ],
        warmup: 'Vì sao các triều đại xưa lại khắc tên người đỗ đạt lên bia đá đặt trên lưng rùa tại Văn Miếu – Quốc Tử Giám?',
        knowledge: [
          'Văn nghị luận thuyết phục người đọc bằng hệ thống luận đề, luận điểm, lí lẽ sắc bén và bằng chứng xác thực.',
          'Văn bia vừa ghi chép sự việc vừa gửi gắm bài học đạo lí truyền đời.',
        ],
        authorWorkIntro: 'Thân Nhân Trung (1418–1499) soạn bài kí năm 1484 thời vua Lê Thánh Tông, khẳng định chân lí bất hủ: "Hiền tài là nguyên khí của quốc gia".',
        beforeReading: ['Giải nghĩa các từ Hán Việt trọng tâm: hiền tài, nguyên khí, hưng thịnh, suy vi.'],
        duringReading: ['Vẽ sơ đồ quan hệ nhân quả: Nguyên khí thịnh → thế nước mạnh → lên cao; Nguyên khí suy → thế nước yếu → xuống thấp.'],
        afterReading: [
          'Chỉ ra vai trò của hiền tài đối với vận mệnh đất nước theo lập luận của Thân Nhân Trung.',
          'Việc dựng bia tiến sĩ mang lại những tác dụng lâu dài nào đối với kẻ sĩ và hậu thế?',
        ],
        mindmapBranches: [
          { label: 'Luận đề trung tâm', items: ['Hiền tài là nguyên khí của quốc gia'] },
          { label: 'Tác dụng dựng bia đá', items: ['Khuyến khích người tài', 'Ngăn ngừa điều ác', 'Làm gương sáng cho muôn đời'] },
        ],
        experienceActivity: 'Khám phá Không gian 3D Bia đá Văn Miếu và chơi trò kéo thả sơ đồ Luận đề – Luận điểm – Lí lẽ – Bằng chứng.',
        practiceTask: 'Hoàn thành bản đồ lập luận bài văn bia.',
        readWriteConnection: 'Viết đoạn văn nêu suy nghĩ về trách nhiệm rèn luyện của người trẻ ngày nay.',
        applicationTask: 'Liên hệ truyền thống hiếu học tại Trường THPT Nguyễn Văn Linh.',
        relatedSceneId: 'bia_da_hien_tai',
      },
      {
        id: 'u3-yeu-va-dong-cam',
        unitId: 3,
        title: 'Yêu và đồng cảm',
        author: 'Phong Tử Khải',
        genre: 'Nghị luận nghệ thuật – xã hội',
        sgkPages: 'Trang 78–81',
        objectives: [
          'Hiểu mối quan hệ giữa tình yêu thương, lòng đồng cảm và sáng tạo nghệ thuật.',
          'Phân tích cách đưa bằng chứng gần gũi từ đời sống trẻ thơ để tăng sức lay động.',
        ],
        warmup: 'Điều gì phân biệt cái nhìn vô cảm với cái nhìn giàu lòng đồng cảm trước thế giới xung quanh?',
        knowledge: ['Lập luận nghị luận không chỉ cần lí lẽ chặt chẽ mà còn cần cảm xúc chân thành và dẫn chứng sinh động.'],
        authorWorkIntro: 'Phong Tử Khải (1898–1975) là họa sĩ, nhà văn nổi tiếng Trung Quốc. Văn bản bàn về tấm lòng đồng cảm như cội nguồn của nghệ thuật và nhân tính.',
        beforeReading: ['Quan sát nhan đề "Yêu và đồng cảm" và dự đoán đối tượng được đề cập.'],
        duringReading: ['Chú ý câu chuyện chú bé sắp xếp đồ vật và cách người nghệ sĩ nhìn vạn vật.'],
        afterReading: ['Theo tác giả, vì sao "tấm lòng của trẻ thơ" lại gần gũi với tâm hồn người nghệ sĩ?'],
        mindmapBranches: [
          { label: 'Cốt lõi lập luận', items: ['Đồng cảm là đặt mình vào vị trí sự vật, con người', 'Nghệ thuật bắt nguồn từ tình yêu thương', 'Bằng chứng sinh động từ đời sống trẻ thơ'] },
        ],
        experienceActivity: 'Tham gia Phòng tranh biện 3D và bình chọn trước – sau tranh luận.',
        practiceTask: 'Phân biệt lí lẽ và bằng chứng trong một đoạn văn của Phong Tử Khải.',
        readWriteConnection: 'Viết đoạn văn bàn về giá trị của lòng đồng cảm trong môi trường học đường.',
        applicationTask: 'Thực hành lắng nghe tích cực trong nhóm thảo luận.',
      },
      {
        id: 'u3-chu-bau-len-nha-tho',
        unitId: 3,
        title: 'Chữ bầu lên nhà thơ',
        author: 'Lê Đạt',
        genre: 'Tiểu luận phê bình văn học',
        sgkPages: 'Trang 82–83',
        objectives: [
          'Hiểu quan niệm độc đáo của Lê Đạt về lao động chữ nghĩa và bản lĩnh sáng tạo của nhà thơ.',
          'Nhận diện nghệ thuật lập luận ngắn gọn, hàm súc, giàu hình ảnh so sánh.',
        ],
        warmup: 'Vì sao có người gọi nhà thơ là "phu chữ"?',
        knowledge: ['Nghị luận văn học hiện đại thường sử dụng cách nói ẩn dụ, đối thoại giàu tính suy ngẫm.'],
        authorWorkIntro: 'Nhà thơ Lê Đạt (1929–2008) nhấn mạnh giá trị quyết định của lao động ngôn từ bền bỉ, nghiêm túc trong sáng tạo thi ca.',
        beforeReading: ['Chú ý cách dùng động từ "bầu lên" trong nhan đề.'],
        duringReading: ['Tìm những câu mang tính tuyên ngôn về nghề thơ trong văn bản.'],
        afterReading: ['Em đồng tình hay muốn trao đổi thêm điều gì với quan niệm "Chữ bầu lên nhà thơ"?'],
        mindmapBranches: [
          { label: 'Quan niệm của Lê Đạt', items: ['Không có thơ hay nếu thiếu lao động chữ nghĩa', 'Chữ là thước đo tài năng nhà thơ', 'Tránh dễ dãi, sáo mòn'] },
        ],
        experienceActivity: 'Thực hành sửa lỗi mạch lạc và liên kết trong bài viết của chính mình.',
        practiceTask: 'Tóm tắt hệ thống luận điểm văn bản bằng 3 câu.',
        readWriteConnection: 'Liên hệ tinh thần lao động chữ nghĩa với nguyên tắc tự viết tay V1 và tự sửa V2.',
        applicationTask: 'Phản biện ý kiến về việc dùng AI làm thơ hộ trong Diễn đàn văn học.',
      },
      {
        id: 'u3-the-gioi-mang',
        unitId: 3,
        title: 'Thực hành đọc: Thế giới mạng và tôi',
        author: 'Nguyễn Thị Hậu',
        genre: 'Văn bản nghị luận xã hội',
        sgkPages: 'Trang 95–96',
        isPracticeReading: true,
        objectives: ['Vận dụng kĩ năng đọc văn nghị luận để phân tích vấn đề ứng xử văn minh trên không gian mạng.'],
        warmup: 'Mạng xã hội mang lại cơ hội gì và thách thức gì cho học sinh lớp 10?',
        knowledge: ['Đọc văn nghị luận xã hội cần đánh giá tính xác thực của bằng chứng và tính thuyết phục của giải pháp.'],
        authorWorkIntro: 'Tác giả Nguyễn Thị Hậu đặt vấn đề làm chủ bản thân, giữ vững nhân cách và tư duy tỉnh táo trong thế giới mạng.',
        beforeReading: ['Nêu một thói quen sử dụng điện thoại em muốn thay đổi.'],
        duringReading: ['Xác định các luận điểm về mặt tích cực và tiêu cực của không gian mạng.'],
        afterReading: ['Đề xuất bộ quy tắc sử dụng mạng xã hội và AI có trách nhiệm cho lớp em.'],
        mindmapBranches: [
          { label: 'Ứng xử số văn minh', items: ['Kiểm chứng thông tin', 'Bảo vệ dữ liệu cá nhân', 'Tôn trọng đối thoại'] },
        ],
        experienceActivity: 'Hoạt động thuyết phục bạn bè sử dụng điện thoại và AI có trách nhiệm trong Diễn đàn.',
        practiceTask: 'Hoàn thành bài tập Thực hành tiếng Việt: Lỗi mạch lạc và liên kết.',
        readWriteConnection: 'Viết bài luận thuyết phục từ bỏ thói quen sao chép thông tin chưa kiểm chứng trên mạng.',
        applicationTask: 'Thực hiện nghiêm nguyên tắc 4 Không – 3 Bắt buộc trong suốt năm học.',
      },
    ],
  },
  {
    id: 4,
    code: 'BÀI 4',
    title: 'Sức sống của sử thi',
    subtitle: 'Âm vang anh hùng ca Hy Lạp cổ đại và sử thi Tây Nguyên – Đắk Lắk',
    sgkRange: 'SGK trang 97–124',
    accentHex: '#6B341E',
    portalColor: '#B85D3B',
    coverImage: '/src/assets/images/unit4_su_thi_1797437690126.jpg',
    vietnameseTopic: {
      id: 'trich_dan',
      title: 'Sử dụng trích dẫn, cước chú và cách đánh dấu phần bị tỉnh lược',
      summary: 'Trích dẫn trung thực trực tiếp/gián tiếp, lập cước chú nguồn rõ ràng và dùng dấu […] đúng quy cách trong báo cáo nghiên cứu.',
      sgkPages: 'Trang 111–113',
    },
    writingPrompt: 'Viết báo cáo nghiên cứu về một vấn đề văn học hoặc văn hóa truyền thống (có trích dẫn, cước chú và tài liệu tham khảo rõ ràng).',
    speakingTopic: 'Trình bày báo cáo kết quả nghiên cứu về giá trị sử thi hoặc văn hóa nhà dài Ê-đê Đắk Lắk.',
    works: [
      {
        id: 'u4-hec-to',
        unitId: 4,
        title: 'Héc-to từ biệt Ăng-đrô-mác',
        author: 'Hô-me-rơ (trích sử thi I-li-át)',
        genre: 'Sử thi anh hùng Hy Lạp cổ đại',
        sgkPages: 'Trang 99–104',
        objectives: [
          'Phân tích xung đột nội tâm giữa bổn phận cộng đồng và tình cảm gia đình của người anh hùng Héc-to.',
          'Nhận biết đặc trưng lời nói trang trọng, định ngữ cố định và tính nhân bản sâu sắc của sử thi Hô-me-rơ.',
        ],
        warmup: 'Trước một lựa chọn giữa hạnh phúc riêng tư của gia đình và danh dự bảo vệ quê hương, người anh hùng sử thi sẽ chọn điều gì?',
        knowledge: [
          'Sử thi kể lại những biến cố trọng đại gắn với vận mệnh cộng đồng, qua hình tượng anh hùng kết tinh vẻ đẹp bộ tộc/dân tộc.',
          'Định ngữ cố định ("Héc-to lừng lẫy mũ trụ sáng loáng", "Ăng-đrô-mác cánh tay trắng ngần") tạo nhịp điệu trang nghiêm.',
        ],
        authorWorkIntro: 'Đoạn trích thuộc Khúc ca VI của sử thi I-li-át (Hô-me-rơ), khắc họa phút chia tay cảm động nơi cổng Xkê giữa chủ tướng thành Tơ-roa Héc-to với vợ Ăng-đrô-mác và con trai nhỏ.',
        beforeReading: ['Tìm hiểu bối cảnh cuộc chiến thành Tơ-roa và nhân vật Héc-to, Ăng-đrô-mác.'],
        duringReading: ['Chú ý chi tiết Héc-to cởi chiếc mũ trụ gắn bờm ngựa khi thấy con trai hoảng sợ.'],
        afterReading: [
          'Lời khuyên can của Ăng-đrô-mác thể hiện nỗi lo âu và tình yêu thương sâu nặng thế nào?',
          'Vì sao Héc-to vẫn quyết ra trận dù biết trước định mệnh nghiệt ngã của thành Tơ-roa?',
          'Phân tích ý nghĩa nhân văn của hành động Héc-to cởi mũ trụ, bế và cầu chúc cho con.',
        ],
        mindmapBranches: [
          { label: 'Héc-to', items: ['Danh dự và trách nhiệm với thành Tơ-roa', 'Tình yêu thương vợ con sâu sắc', 'Cởi mũ trụ bế con'] },
          { label: 'Ăng-đrô-mác', items: ['Mất cha và bảy anh trai', 'Héc-to là tất cả chỗ dựa', 'Nước mắt xen nụ cười'] },
        ],
        experienceActivity: 'Khám phá Thành Tơ-roa 3D và trò chuyện với hai nhân vật AI Héc-to, Ăng-đrô-mác.',
        practiceTask: 'Liệt kê các định ngữ cố định trong đoạn trích và nêu tác dụng nghệ thuật.',
        readWriteConnection: 'Viết đoạn văn phân tích vẻ đẹp nhân văn của nhân vật Héc-to.',
        applicationTask: 'So sánh quan niệm danh dự của Héc-to với khát vọng cộng đồng của Đăm Săn.',
        relatedSceneId: 'hec_to_tu_biet',
        relatedCharacterIds: ['hec-to', 'ang-dro-mac'],
      },
      {
        id: 'u4-dam-san',
        unitId: 4,
        title: 'Đăm Săn đi bắt Nữ Thần Mặt Trời',
        author: 'Sử thi Ê-đê (dân gian Tây Nguyên)',
        genre: 'Sử thi anh hùng Việt Nam (Khan Ê-đê)',
        sgkPages: 'Trang 105–110',
        objectives: [
          'Phân tích khát vọng táo bạo, ý chí kiên cường và vẻ đẹp kì vĩ của tù trưởng Đăm Săn.',
          'Hiểu rõ không gian văn hóa nhà dài, buôn làng Ê-đê và phân biệt rõ không gian sử thi hư cấu với tư liệu văn hóa đời thực.',
        ],
        warmup: 'Em biết gì về nghệ thuật kể khan (hát kể sử thi) bên bếp lửa nhà dài của đồng bào Ê-đê ở tỉnh Đắk Lắk?',
        knowledge: [
          'Sử thi Tây Nguyên sử dụng lối so sánh phóng đại, trùng điệp, nhịp điệu hào hùng giàu chất nhạc.',
          'Cần phân biệt rạch ròi giữa không gian thần thoại trong tác phẩm (Rừng Đen, nhà Nữ Thần Mặt Trời) với địa danh thực tế ngoài đời.',
        ],
        authorWorkIntro: 'Trích từ sử thi Đăm Săn – kiệt tác văn hóa dân gian của đồng bào Ê-đê Tây Nguyên, kể chuyến hành trình phi thường của Đăm Săn vượt qua mọi hiểm nguy đi hỏi cưới Nữ Thần Mặt Trời.',
        beforeReading: ['Tìm hiểu phong tục nhà dài, cầu thang, bếp lửa, chiêng đồng của người Ê-đê từ nguồn kiểm chứng.'],
        duringReading: ['Theo dõi cuộc đối thoại giữa Đăm Săn với Đăm Par Kvây và với Nữ Thần Mặt Trời; chú ý thử thách Rừng Sáp Đen.'],
        afterReading: [
          'Vì sao Đăm Par Kvây hết lời can ngăn nhưng Đăm Săn vẫn kiên quyết lên đường?',
          'Phân tích ý nghĩa khát vọng chinh phục thiên nhiên và cái chết bi tráng trong Rừng Sáp Đen của Đăm Săn.',
          'Vẻ đẹp văn hóa Ê-đê hiện lên như thế nào qua chi tiết ngôi nhà, cầu thang và nghi thức đón khách?',
        ],
        mindmapBranches: [
          { label: 'Hành trình sử thi', items: ['Qua buôn Đăm Par Kvây', 'Tới nhà Nữ Thần Mặt Trời', 'Bị từ chối và vượt Rừng Sáp Đen'] },
          { label: 'Hình tượng Đăm Săn', items: ['Khát vọng lớn lao, táo bạo', 'Không khuất phục trước hiểm nguy', 'Biểu tượng sức mạnh cộng đồng'] },
          { label: 'Văn hóa Ê-đê (kiểm chứng)', items: ['Nhà dài truyền thống', 'Cầu thang, bếp lửa, thổ cẩm', 'Không đồng nhất sử thi với GPS thực'] },
        ],
        experienceActivity: 'Trải nghiệm Không gian 3D Sử thi Đăm Săn với 2 chế độ tách biệt: Chế độ Sử thi & Chế độ Nghiên cứu văn hóa Ê-đê.',
        practiceTask: 'Lập bản đồ hành trình sử thi và hoàn thành Phiếu nghiên cứu văn hóa Đắk Lắk.',
        readWriteConnection: 'Viết báo cáo nghiên cứu ngắn về một nét văn hóa Ê-đê có trích dẫn và cước chú chuẩn.',
        applicationTask: 'Ghé thăm Góc văn hóa Đắk Lắk để xoay 360° mô hình Nhà dài, Chiêng đồng và Thổ cẩm.',
        relatedSceneId: 'su_thi_dam_san',
        relatedCharacterIds: ['dam-san', 'nu-than-mat-troi'],
      },
      {
        id: 'u4-ra-ma',
        unitId: 4,
        title: 'Thực hành đọc: Ra-ma buộc tội',
        author: 'Van-mi-ki (trích sử thi Ra-ma-y-a-na)',
        genre: 'Sử thi Ấn Độ cổ đại',
        sgkPages: 'Trang 121–124',
        isPracticeReading: true,
        objectives: ['Vận dụng kĩ năng đọc sử thi để phân tích thử thách danh dự và phẩm giá của Ra-ma và Xi-ta.'],
        warmup: 'Trong sử thi cổ đại, danh dự cộng đồng và tình yêu cá nhân thường đối mặt với thử thách nghiệt ngã nào?',
        knowledge: ['Sử thi Ấn Độ đề cao đạo lí (Dharma), bổn phận đức vua và phẩm giá trong sạch.'],
        authorWorkIntro: 'Đoạn trích kể cuộc gặp gỡ đầy kịch tính giữa hoàng tử Ra-ma và nàng Xi-ta sau chiến thắng quỷ vương Ra-va-na.',
        beforeReading: ['Đọc phần tóm tắt bối cảnh sử thi Ra-ma-y-a-na.'],
        duringReading: ['Chú ý lời nói nghiêm khắc của Ra-ma trước công chúng và hành động bước vào giàn lửa của Xi-ta.'],
        afterReading: ['Nhận xét về thái độ của Ra-ma và phẩm chất cao quý của nàng Xi-ta.'],
        mindmapBranches: [
          { label: 'Kịch tính đoạn trích', items: ['Lời buộc tội vì danh dự cộng đồng', 'Xi-ta bước lên giàn lửa chứng minh trong sạch'] },
        ],
        experienceActivity: 'Khám phá không gian 3D Ra-ma buộc tội và so sánh 3 nền sử thi Hy Lạp – Ê-đê – Ấn Độ.',
        practiceTask: 'Thực hành viết trích dẫn trực tiếp và cước chú cho đoạn trích.',
        readWriteConnection: 'Viết đoạn văn nêu cảm nhận về lòng chung thủy và bản lĩnh của nàng Xi-ta.',
        applicationTask: 'Tổng hợp bảng so sánh ba nhân vật anh hùng: Héc-to, Đăm Săn, Ra-ma.',
        relatedSceneId: 'ra_ma_buoc_toi',
      },
    ],
  },
  {
    id: 5,
    code: 'BÀI 5',
    title: 'Tích trò sân khấu dân gian',
    subtitle: 'Tinh hoa chiếu chèo sân đình, tiếng cười tuồng đồ và nghệ thuật múa rối nước Việt Nam',
    sgkRange: 'SGK trang 125–155',
    accentHex: '#8A2A34',
    portalColor: '#B53847',
    coverImage: '/src/assets/images/unit5_san_khau_1797437691542.jpg',
    vietnameseTopic: null,
    writingPrompt: 'Viết báo cáo nghiên cứu về một vấn đề văn hóa truyền thống Việt Nam (chèo cổ, tuồng đồ hoặc múa rối nước).',
    speakingTopic: 'Lắng nghe và phản hồi về một bài thuyết trình kết quả nghiên cứu di sản sân khấu dân gian Việt Nam.',
    works: [
      {
        id: 'u5-xuy-van',
        unitId: 5,
        title: 'Xuý Vân giả dại',
        author: 'Chèo cổ dân gian (trích vở Kim Nham)',
        genre: 'Kịch bản chèo cổ',
        sgkPages: 'Trang 127–132',
        objectives: [
          'Nhận biết đặc trưng nghệ thuật chèo: tính ước lệ, kết hợp lời hát – điệu múa – tiếng đế – đạo cụ quạt giấy.',
          'Cảm thông với bi kịch tình yêu, khát vọng hạnh phúc chính đáng ẩn sau lớp mặt nạ giả dại của Xuý Vân.',
        ],
        warmup: 'Trên sân khấu truyền thống không có phông nền cầu kì, làm sao nghệ sĩ thể hiện được nội tâm giằng xé của nhân vật?',
        knowledge: [
          'Chèo là nghệ thuật sân khấu dân gian tổng hợp (hát, múa, diễn xuất, dàn nhạc dân tộc và tiếng đế của khán giả).',
          'Điệu múa "xe tơ", "dệt cửi", "bắt nhện" mang tính ước lệ cao, lột tả mâu thuẫn giữa mơ ước và thực tại.',
        ],
        authorWorkIntro: 'Lớp chèo Xuý Vân giả dại là đỉnh cao nghệ thuật chèo cổ Việt Nam, khắc họa sâu sắc nỗi cô đơn và bi kịch của người phụ nữ trong xã hội phong kiến.',
        beforeReading: ['Tìm hiểu các khái niệm: chiếu chèo, tiếng đế, điệu quá giang, điệu con gà rừng, điệu hát ngược.'],
        duringReading: ['Chú ý lời chỉ dẫn sân khấu và sự tương phản giữa lời nói "điên" với tâm trạng thật tỉnh táo, đau đớn.'],
        afterReading: [
          'Vì sao Xuý Vân phải giả dại? Chỉ ra những câu hát bộc lộ khát vọng gia đình bình dị của nàng.',
          'Phân tích vai trò của chiếc quạt giấy, trống đế và tiếng đế trong lớp diễn.',
        ],
        mindmapBranches: [
          { label: 'Tâm trạng Xuý Vân', items: ['Bức bối, cô đơn khi chồng đi học xa', 'Ước mơ "con cá rô nằm vũng chân trâu"', 'Giằng xé giữa thật và giả dại'] },
          { label: 'Nghệ thuật chèo', items: ['Chiếu chèo sân đình', 'Quạt giấy & múa ước lệ', 'Dàn nhạc: trống đế, đàn nguyệt, đàn nhị'] },
        ],
        experienceActivity: 'Khám phá Sân khấu chèo 3D Xuý Vân giả dại: tương tác dàn nhạc dân tộc, quạt giấy, xem hoạt cảnh biểu diễn và phân vai.',
        practiceTask: 'Phân biệt nghệ thuật chèo và tuồng qua bảng tiêu chí chuẩn.',
        readWriteConnection: 'Viết đoạn văn bày tỏ sự cảm thông với nhân vật Xuý Vân.',
        applicationTask: 'Lưu ý: Mọi làn điệu chèo truyền thống cần đối chiếu từ tư liệu sân khấu chính thống, không nhầm âm thanh AI là làn điệu nguyên bản.',
        relatedSceneId: 'xuy_van_gia_dai',
        relatedCharacterIds: ['xuy-van'],
      },
      {
        id: 'u5-huyen-duong',
        unitId: 5,
        title: 'Huyện đường',
        author: 'Tuồng đồ dân gian (trích Nghêu, Sò, Ốc, Hến)',
        genre: 'Kịch bản tuồng đồ (tuồng hài)',
        sgkPages: 'Trang 133–138',
        objectives: [
          'Phân tích nghệ thuật châm biếm sắc sảo bộ mặt tham nhũng, háo sắc, xử án bất công của quan lại phong kiến.',
          'Nhận biết thủ pháp tự giới thiệu (xưng danh), lời bàng bạch và cử chỉ ước lệ trong tuồng đồ.',
        ],
        warmup: 'Tiếng cười trào phúng trên sân khấu dân gian có sức mạnh phê phán xã hội như thế nào?',
        knowledge: [
          'Tuồng đồ phản ánh sinh động đời sống bình dân và châm biếm thói hư tật xấu của tầng lớp thống trị.',
          'Nhân vật tuồng thường tự bộc lộ bản chất thật qua lời nói lối, hát nam và lời nói riêng với khán giả.',
        ],
        authorWorkIntro: 'Đoạn trích Huyện đường khắc họa chân dung Tri huyện Trìa và Đề lại trước phiên xử kiện vụ trộm nhà Trùm Sò, tạo tiếng cười phê phán sâu cay.',
        beforeReading: ['Chú ý các vai diễn: Tri huyện, Đề lại, Lính lệ, Thị Hến, Trùm Sò.'],
        duringReading: ['Gạch chân những câu tự xưng bộc lộ bản chất "ăn hối lộ" của Tri huyện và Đề lại.'],
        afterReading: [
          'Bản chất của Tri huyện và Đề lại bộc lộ trực tiếp qua những lời thoại và hành động nào?',
          'Vì sao tiếng cười trong Huyện đường vẫn còn ý nghĩa cảnh tỉnh hôm nay?',
        ],
        mindmapBranches: [
          { label: 'Chân dung quan lại', items: ['Tri huyện: háo sắc, tham tiền, xử án thiên vị', 'Đề lại: tinh ranh, đồng lõa chia chác', 'Lính lệ: quát nạt dân đen'] },
          { label: 'Thủ pháp tuồng đồ', items: ['Tự xưng danh phơi bày bản chất', 'Ngôn ngữ bình dân sắc bén', 'Tiếng cười trào phúng'] },
        ],
        experienceActivity: 'Khám phá Sân khấu tuồng 3D Huyện đường và trò chuyện với nhân vật Tri huyện.',
        practiceTask: 'Soạn bảng phân vai sân khấu hóa ngắn (3–5 phút) cho nhóm học tập.',
        readWriteConnection: 'Viết đoạn văn phân tích nghệ thuật tạo tiếng cười trào phúng trong Huyện đường.',
        applicationTask: 'Tổ chức tiểu phẩm sân khấu hóa trong Diễn đàn văn học.',
        relatedSceneId: 'huyen_duong',
        relatedCharacterIds: ['tri-huyen'],
      },
      {
        id: 'u5-mua-roi-nuoc',
        unitId: 5,
        title: 'Múa rối nước – hiện đại soi bóng tiền nhân',
        author: 'Phạm Thuỳ Dung',
        genre: 'Văn bản thông tin tổng hợp',
        sgkPages: 'Trang 139–143',
        objectives: [
          'Nắm bắt thông tin cốt lõi về nguồn gốc, kiến trúc thủy đình, kĩ thuật điều khiển con rối và giá trị di sản múa rối nước.',
          'Đề xuất giải pháp sáng tạo bảo tồn nghệ thuật dân gian trong đời sống giới trẻ.',
        ],
        warmup: 'Điều gì khiến sân khấu mặt nước của múa rối nước Việt Nam trở thành nghệ thuật độc đáo trên thế giới?',
        knowledge: ['Văn bản thông tin tổng hợp kết hợp thuyết minh khách quan với yếu tố miêu tả, biểu cảm và phương tiện phi ngôn ngữ.'],
        authorWorkIntro: 'Bài viết giới thiệu vẻ đẹp trí tuệ của nông dân đồng bằng Bắc Bộ qua kiến trúc thủy đình, chú Tễu và hệ thống sào dây giấu kín dưới mặt nước.',
        beforeReading: ['Quan sát nhan đề "hiện đại soi bóng tiền nhân" để nắm thông điệp kết nối quá khứ – hiện tại.'],
        duringReading: ['Ghi chú cấu tạo sân khấu thủy đình, vai trò chú Tễu và các tích trò tiêu biểu.'],
        afterReading: ['Theo em, công nghệ 3D và truyền thông số có thể hỗ trợ bảo tồn múa rối nước như thế nào?'],
        mindmapBranches: [
          { label: 'Nhà thủy đình', items: ['Sân khấu mặt nước', 'Mành tre che buồng trò', 'Hệ thống sào, dây điều khiển'] },
          { label: 'Giá trị di sản', items: ['Nhân vật Chú Tễu hóm hỉnh', 'Gắn với văn minh lúa nước', 'Sức sống đương đại'] },
        ],
        experienceActivity: 'Khám phá Nhà thủy đình và Sân khấu múa rối nước 3D.',
        practiceTask: 'Thiết kế poster/infographic giới thiệu một tích trò sân khấu dân gian.',
        readWriteConnection: 'Viết báo cáo nghiên cứu về bảo tồn sân khấu dân gian trong giới trẻ.',
        applicationTask: 'Trưng bày sản phẩm tại Triển lãm di sản sân khấu dân gian.',
        relatedSceneId: 'mua_roi_nuoc',
      },
      {
        id: 'u5-hon-thieng',
        unitId: 5,
        title: 'Thực hành đọc: Hồn thiêng đưa đường',
        author: 'Trích tuồng cổ Sơn Hậu',
        genre: 'Tuồng lịch sử (tuồng thầy)',
        sgkPages: 'Trang 153–155',
        isPracticeReading: true,
        objectives: ['Phân biệt sắc thái bi tráng của tuồng lịch sử với sắc thái châm biếm của tuồng đồ.'],
        warmup: 'Tuồng lịch sử tôn vinh những giá trị đạo đức và khí phách anh hùng nào?',
        knowledge: ['Tuồng thầy (tuồng lịch sử) mang âm hưởng bi tráng, ca ngợi lòng trung nghĩa và tinh thần xả thân vì nghĩa lớn.'],
        authorWorkIntro: 'Đoạn trích từ vở tuồng kinh điển Sơn Hậu thể hiện lòng trung nghĩa kiên trinh của các trung thần.',
        beforeReading: ['Ôn lại đặc trưng kịch bản tuồng từ văn bản Huyện đường.'],
        duringReading: ['Chú ý giọng điệu trang trọng, bi tráng và yếu tố kì ảo nâng tầm tinh thần trung nghĩa.'],
        afterReading: ['So sánh cảm hứng chủ đạo của Hồn thiêng đưa đường và Huyện đường.'],
        mindmapBranches: [
          { label: 'Âm hưởng bi tráng', items: ['Đề cao trung nghĩa', 'Khác biệt rõ với tiếng cười châm biếm tuồng đồ'] },
        ],
        experienceActivity: 'Ôn tập tổng hợp Học kì I qua 5 bài học.',
        practiceTask: 'Hoàn thành Đấu trường kiến thức Ôn tập Học kì I.',
        readWriteConnection: 'Tổng kết hồ sơ học tập số Học kì I.',
        applicationTask: 'Tham gia bình chọn sản phẩm xuất sắc nhất của lớp.',
      },
    ],
  },
];

export interface DakLakTopic {
  id: string;
  title: string;
  subtitle: string;
  unitLink: string;
  artifactModel: 'nha_dai' | 'chieng_dong' | 'tho_cam' | 'quat_cheo' | 'trong_tuong' | 'thuy_dinh';
  artifactName: string;
  verifiedFacts: string[];
  epicVsRealityNote: string;
  verifiedSources: string[];
  guidingQuestions: string[];
}

export const DAK_LAK_TOPICS: DakLakTopic[] = [
  {
    id: 'dl-1',
    title: 'Không gian văn hóa Ê-đê qua sử thi Đăm Săn',
    subtitle: 'Di sản kể khan và không gian văn hóa Cồng chiêng Tây Nguyên',
    unitLink: 'Bài 4 – Sử thi Đăm Săn (SGK tr. 105–110)',
    artifactModel: 'chieng_dong',
    artifactName: 'Bộ Chiêng đồng Tây Nguyên (Knah)',
    verifiedFacts: [
      'Không gian văn hóa Cồng chiêng Tây Nguyên được UNESCO ghi danh là Di sản văn hóa phi vật thể đại diện của nhân loại (2005/2008).',
      'Kể khan (hát kể sử thi) của người Ê-đê thường diễn ra vào ban đêm quanh bếp lửa trong nhà dài, nghệ nhân vừa ngâm kể vừa diễn tả nhịp điệu cộng đồng.',
      'Trong sử thi Đăm Săn, chiêng đồng, ché rượu cần và lễ hội cộng đồng là biểu tượng của sự giàu có, đoàn kết và uy tín tù trưởng.',
    ],
    epicVsRealityNote:
      'Phân biệt rõ: Rừng Sáp Đen và nhà Nữ Thần Mặt Trời là không gian thần thoại – nghệ thuật của sử thi, KHÔNG phải địa điểm GPS ngoài đời thực tại Đắk Lắk.',
    verifiedSources: [
      'SGK Ngữ văn 10 Tập 1 (Chương trình GDPT 2018), Bài 4, trang 105–110.',
      'Hồ sơ Di sản văn hóa phi vật thể UNESCO – Không gian văn hóa Cồng chiêng Tây Nguyên.',
      'Bảo tàng Đắk Lắk – Chuyên đề Văn hóa dân tộc Ê-đê.',
    ],
    guidingQuestions: [
      'Nghệ thuật kể khan trong nhà dài có điểm gì giống và khác việc đọc văn bản in trên lớp?',
      'Vì sao không được đồng nhất địa danh trong sử thi Đăm Săn với tọa độ bản đồ thực tế?',
    ],
  },
  {
    id: 'dl-2',
    title: 'Giá trị văn hóa và kiến trúc nhà dài Ê-đê',
    subtitle: 'Chế độ mẫu hệ, cầu thang gỗ đẽo và bếp lửa cộng đồng',
    unitLink: 'Bài 4 – Đăm Săn & Văn hóa địa phương Đắk Lắk',
    artifactModel: 'nha_dai',
    artifactName: 'Nhà dài truyền thống Ê-đê (Sang)',
    verifiedFacts: [
      'Nhà dài Ê-đê là nhà sàn làm bằng gỗ, tre, mái lợp tranh, kết cấu nối dài thêm gian mỗi khi có con gái trong gia đình lập gia đình theo truyền thống mẫu hệ.',
      'Cầu thang đẽo từ thân cây gỗ lớn (thường có bậc lẻ), trên cầu thang chính chạm hình bầu sữa mẹ và vầng trăng khuyết biểu trưng cho sự sinh sôi, kính trọng người phụ nữ.',
      'Gian Gah là không gian tiếp khách, đặt ghế Kpan dài, chiêng đồng và bếp lửa chung; gian Ôk là không gian sinh hoạt của các gia đình nhỏ.',
    ],
    epicVsRealityNote:
      'Nhà dài trong thực tế có kích thước và cấu trúc thực dụng theo điều kiện tự nhiên Tây Nguyên, khác với lối miêu tả phóng đại kì vĩ ("dài bằng một tiếng chiêng ngân") trong sử thi.',
    verifiedSources: [
      'Bảo tàng Đắk Lắk – Tư liệu kiến trúc nhà dài Ê-đê.',
      'Tài liệu Giáo dục địa phương tỉnh Đắk Lắk (cấp THPT).',
    ],
    guidingQuestions: [
      'Hai hình tượng chạm khắc trên cầu thang chính nhà dài Ê-đê mang ý nghĩa văn hóa gì?',
      'Gian Gah thể hiện tinh thần gắn kết cộng đồng của buôn làng ra sao?',
    ],
  },
  {
    id: 'dl-3',
    title: 'Nghệ thuật dệt thổ cẩm và hoa văn truyền thống Tây Nguyên',
    subtitle: 'Sắc chàm, đỏ, vàng và kĩ thuật dệt kteh giàu biểu tượng',
    unitLink: 'Bài 4 – Không gian văn hóa cộng đồng',
    artifactModel: 'tho_cam',
    artifactName: 'Tấm Thổ cẩm Ê-đê (Kteh)',
    verifiedFacts: [
      'Thổ cẩm Ê-đê truyền thống có nền màu chàm/đen chủ đạo, điểm xuyết hoa văn đỏ, trắng, vàng bằng sợi bông nhuộm tự nhiên từ vỏ cây, rễ rừng.',
      'Hoa văn hình học mô phỏng thiên nhiên quen thuộc: sóng nước, hoa rừng, chim, rùa, cầu thang nhà sàn.',
      'Kĩ thuật dệt kteh tạo đường viền nổi bền đẹp ở gấu váy, khố và áo truyền thống trong các dịp lễ hội.',
    ],
    epicVsRealityNote:
      'Dữ liệu kĩ thuật dệt và màu sắc được kiểm chứng từ tư liệu bảo tàng và làng nghề dệt thổ cẩm Đắk Lắk (như buôn Tơng Jú), không thêm chi tiết suy diễn.',
    verifiedSources: [
      'Tài liệu Giáo dục địa phương tỉnh Đắk Lắk.',
      'Sở Văn hóa, Thể thao và Du lịch tỉnh Đắk Lắk.',
    ],
    guidingQuestions: [
      'Màu sắc chủ đạo trên thổ cẩm Ê-đê gắn bó thế nào với thiên nhiên núi rừng Tây Nguyên?',
      'Học sinh lớp 10 có thể làm gì để quảng bá vẻ đẹp thổ cẩm địa phương?',
    ],
  },
  {
    id: 'dl-4',
    title: 'Đặc trưng nghệ thuật chèo qua Xuý Vân giả dại',
    subtitle: 'Chiếu chèo sân đình, quạt giấy ước lệ và dàn nhạc dân tộc',
    unitLink: 'Bài 5 – Xuý Vân giả dại (SGK tr. 127–132)',
    artifactModel: 'quat_cheo',
    artifactName: 'Quạt giấy và Chiếu chèo truyền thống',
    verifiedFacts: [
      'Nghệ thuật chèo hình thành ở đồng bằng Bắc Bộ, biểu diễn trên chiếu chèo trải giữa sân đình, khán giả ngồi quây quần ba mặt.',
      'Chiếc quạt giấy là đạo cụ đa năng ước lệ: vừa che mặt thẹn thùng, vừa hóa khung cửi, con thoi, cánh chim hay biểu tượng nỗi rối bời tâm trạng.',
      'Dàn nhạc chèo gồm trống đế (giữ nhịp và "chấm câu" cho diễn viên), đàn nguyệt, đàn nhị, sáo trúc.',
    ],
    epicVsRealityNote:
      'Âm thanh mô phỏng trong ứng dụng chỉ là lời dẫn thuyết minh học tập; khi nghe làn điệu chèo cổ cần đối chiếu bản thu nghệ nhân chính thống.',
    verifiedSources: [
      'SGK Ngữ văn 10 Tập 1, Bài 5, trang 127–132.',
      'Nhà hát Chèo Việt Nam – Tư liệu giới thiệu nghệ thuật Chèo truyền thống.',
    ],
    guidingQuestions: [
      'Vì sao chiếc quạt giấy có thể thay thế nhiều đạo cụ phức tạp trên sân khấu chèo?',
      'Tiếng đế từ khán giả tạo nên mối quan hệ đặc biệt nào trong nghệ thuật chèo?',
    ],
  },
  {
    id: 'dl-5',
    title: 'Tiếng cười châm biếm trong Huyện đường & Bảo tồn sân khấu dân gian',
    subtitle: 'Nghệ thuật tuồng đồ và trách nhiệm của thế hệ trẻ',
    unitLink: 'Bài 5 – Huyện đường (SGK tr. 133–138)',
    artifactModel: 'trong_tuong',
    artifactName: 'Trống chầu và Đạo cụ sân khấu Tuồng',
    verifiedFacts: [
      'Tuồng đồ sử dụng thủ pháp cường điệu, ước lệ, hóa trang mặt nạ/vẽ mặt đặc trưng để bộc lộ bản chất nhân vật ngay khi xuất hiện.',
      'Trống chầu giữ vai trò dẫn dắt nhịp điệu diễn xuất và tạo điểm nhấn cho những tình huống châm biếm sắc sảo.',
      'Bảo tồn sân khấu dân gian trong giới trẻ cần kết hợp trải nghiệm trực tiếp, sân khấu hóa học đường và số hóa tư liệu chuẩn xác.',
    ],
    epicVsRealityNote:
      'Phân biệt tuồng đồ (châm biếm đời sống như Nghêu, Sò, Ốc, Hến) với tuồng thầy/tuồng lịch sử (bi tráng như Sơn Hậu).',
    verifiedSources: [
      'SGK Ngữ văn 10 Tập 1, Bài 5, trang 133–138.',
      'Viện Sân khấu – Điện ảnh Việt Nam.',
    ],
    guidingQuestions: [
      'Theo em, làm thế nào để đưa sân khấu chèo, tuồng đến gần hơn với học sinh THPT hôm nay?',
    ],
  },
  {
    id: 'dl-6',
    title: 'Nghệ thuật múa rối nước Việt Nam',
    subtitle: 'Trí tuệ dân gian nơi nhà thủy đình và sức sống hiện đại',
    unitLink: 'Bài 5 – Múa rối nước – hiện đại soi bóng tiền nhân (SGK tr. 139–143)',
    artifactModel: 'thuy_dinh',
    artifactName: 'Mô hình Nhà thủy đình Múa rối nước',
    verifiedFacts: [
      'Múa rối nước ra đời gắn liền với nền văn minh lúa nước đồng bằng sông Hồng, lấy mặt nước ao làng làm sân khấu biểu diễn.',
      'Nghệ nhân đứng ngâm mình sau mành tre trong buồng trò, điều khiển con rối gỗ sung phủ sơn ta bằng hệ thống sào, dây, máy ngầm dưới nước.',
      'Chú Tễu là nhân vật dẫn chuyện dí dỏm, giàu tinh thần lạc quan và gần gũi với người lao động.',
    ],
    epicVsRealityNote:
      'Mô hình 3D giúp học sinh quan sát cấu trúc không gian thủy đình để hiểu rõ văn bản thông tin; khuyến khích xem trực tiếp hoặc tư liệu nhà hát múa rối uy tín.',
    verifiedSources: [
      'SGK Ngữ văn 10 Tập 1, Bài 5, trang 139–143.',
      'Nhà hát Múa rối Việt Nam.',
    ],
    guidingQuestions: [
      'Cơ chế sân khấu mặt nước tạo nên sức hấp dẫn đặc biệt nào cho múa rối nước?',
    ],
  },
];

export interface SurveyQuestion {
  index: number;
  criterion: string;
  text: string;
}

export const SURVEY_12_QUESTIONS: SurveyQuestion[] = [
  { index: 1, criterion: 'Hứng thú học Ngữ văn', text: 'Em cảm thấy hào hứng và mong chờ các tiết học Ngữ văn 10.' },
  { index: 2, criterion: 'Hứng thú học Ngữ văn', text: 'Không gian 3D và trải nghiệm tương tác giúp em dễ nhập tâm vào tác phẩm văn học hơn.' },
  { index: 3, criterion: 'Thói quen đọc sách, ghi chép & tự học', text: 'Em chủ động tự đọc văn bản SGK và ghi nhật kí đọc sách viết tay trước khi đến lớp.' },
  { index: 4, criterion: 'Thói quen đọc sách, ghi chép & tự học', text: 'Em biết lập sơ đồ tư duy A3 hoặc infographic để hệ thống kiến thức sau mỗi bài học.' },
  { index: 5, criterion: 'Năng lực đọc hiểu theo thể loại', text: 'Em nhận diện rõ đặc trưng thể loại (truyện kể, thơ ca, nghị luận, sử thi, sân khấu dân gian).' },
  { index: 6, criterion: 'Năng lực đọc hiểu theo thể loại', text: 'Em biết tìm dẫn chứng cụ thể kèm số trang SGK để chứng minh cho nhận định văn học của mình.' },
  { index: 7, criterion: 'Năng lực viết & tự sửa lỗi', text: 'Em tự lập dàn ý, viết tay bản nháp V1 và tự chỉnh sửa thành bản V2 dựa trên góp ý.' },
  { index: 8, criterion: 'Năng lực viết & tự sửa lỗi', text: 'Em nhận diện và tự khắc phục được các lỗi dùng từ Hán Việt, trật tự từ, mạch lạc và trích dẫn.' },
  { index: 9, criterion: 'Sự tự tin nói, nghe & tranh biện', text: 'Em tự tin phát biểu, đọc diễn cảm hoặc thuyết trình báo cáo nghiên cứu trước tập thể lớp.' },
  { index: 10, criterion: 'Sự tự tin nói, nghe & tranh biện', text: 'Em biết lắng nghe tôn trọng và phản biện có lí lẽ, bằng chứng trong các buổi tranh biện.' },
  { index: 11, criterion: 'Sử dụng công nghệ số & AI có trách nhiệm', text: 'Em hiểu và tuân thủ nghiêm nguyên tắc 4 Không – 3 Bắt buộc, không dùng AI viết bài hộ.' },
  { index: 12, criterion: 'Sử dụng công nghệ số & AI có trách nhiệm', text: 'Em luôn kiểm chứng lại câu trả lời của nhân vật AI bằng SGK và không tải thông tin cá nhân nhạy cảm.' },
];

export const FOUR_NO_THREE_MUST = {
  fourNo: [
    'Không dùng AI viết bài hộ.',
    'Không sao chép kết quả AI chưa kiểm chứng bằng SGK.',
    'Không đưa dữ liệu cá nhân nhạy cảm lên công cụ công cộng (phải che thông tin cá nhân trên ảnh bài viết).',
    'Không sử dụng AI trong bài kiểm tra viết độc lập trên giấy.',
  ],
  threeMust: [
    'Bắt buộc 1: Có bản nháp V1 do học sinh tự viết tay.',
    'Bắt buộc 2: Có nhật kí tiếp nhận và phản biện góp ý AI (ghi rõ đồng ý hay từ chối kèm lí do).',
    'Bắt buộc 3: Có bản hoàn thiện V2 do học sinh tự sửa, được đánh giá đồng đẳng và giáo viên thẩm định.',
  ],
};
