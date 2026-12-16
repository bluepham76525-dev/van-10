import { QUESTIONS_PART_1, type CognitiveLevel, type SgkQuestion } from './questionsPart1.ts';
import { QUESTIONS_PART_2 } from './questionsPart2.ts';

export type { CognitiveLevel, SgkQuestion };

export const ALL_250_QUESTIONS: SgkQuestion[] = [...QUESTIONS_PART_1, ...QUESTIONS_PART_2];

export type GameMode =
  | 'quiz_arena'
  | 'speed_blitz'
  | 'evidence_court'
  | 'quote_match'
  | 'error_hunter'
  | 'compare_duel'
  | 'timeline_master';

export interface LiteraryGame {
  id: string;
  unitId: number;
  orderInUnit: number;
  title: string;
  subtitle: string;
  mode: GameMode;
  modeLabel: string;
  questionCount: number;
  timeLimitSec: number;
  questionFilterOffset: number; // Ensures each of the 5 games per unit draws distinct question slices!
  badgeIcon: string;
}

export const ALL_25_GAMES: LiteraryGame[] = [
  // BÀI 1 (5 trò chơi – 50 câu hỏi chia đều 10 câu/trò chơi)
  {
    id: 'g1-1', unitId: 1, orderInUnit: 1,
    title: 'Giải mã Thần thoại suy nguyên',
    subtitle: 'Nhận diện Thần Trụ Trời, Thần Sét, Thần Gió và tư duy vũ trụ cổ sơ',
    mode: 'quiz_arena', modeLabel: 'Đấu trường tri thức', questionCount: 10, timeLimitSec: 240, questionFilterOffset: 0, badgeIcon: 'Mountain',
  },
  {
    id: 'g1-2', unitId: 1, orderInUnit: 2,
    title: 'Phiên tòa Minh ti: Truy tìm bằng chứng',
    subtitle: 'Đối chất cùng Ngô Tử Văn, Thổ Công và Diêm Vương theo SGK tr. 15–21',
    mode: 'evidence_court', modeLabel: 'Phiên tòa bằng chứng', questionCount: 10, timeLimitSec: 240, questionFilterOffset: 10, badgeIcon: 'Scale',
  },
  {
    id: 'g1-3', unitId: 1, orderInUnit: 3,
    title: 'Ánh đuốc nhà tù tỉnh Sơn',
    subtitle: 'Giải mã tình huống truyện, tương phản nghệ thuật và nhân cách Huấn Cao',
    mode: 'quote_match', modeLabel: 'Nhận diện chi tiết đắt', questionCount: 10, timeLimitSec: 220, questionFilterOffset: 20, badgeIcon: 'Flame',
  },
  {
    id: 'g1-4', unitId: 1, orderInUnit: 4,
    title: 'Mê cung Tê-dê & Tốc độ truyện kể',
    subtitle: 'Vượt thử thách tốc độ với Tê-dê và lí thuyết điểm nhìn trần thuật',
    mode: 'speed_blitz', modeLabel: 'Thử thách tốc độ', questionCount: 10, timeLimitSec: 180, questionFilterOffset: 30, badgeIcon: 'Compass',
  },
  {
    id: 'g1-5', unitId: 1, orderInUnit: 5,
    title: 'Bậc thầy từ Hán Việt & Tổng hợp Bài 1',
    subtitle: 'Thử thách Vận dụng – Vận dụng cao kết nối 4 văn bản Bài 1',
    mode: 'error_hunter', modeLabel: 'Săn lỗi & Tổng hợp', questionCount: 10, timeLimitSec: 240, questionFilterOffset: 40, badgeIcon: 'Award',
  },

  // BÀI 2 (5 trò chơi)
  {
    id: 'g2-1', unitId: 2, orderInUnit: 1,
    title: 'Vườn Hai-cư & Khoảnh khắc mùa',
    subtitle: 'Giải mã quý ngữ 5–7–5 của Ba-sô, Bu-sôn, Ít-sa và mở đầu Thu hứng',
    mode: 'quote_match', modeLabel: 'Cảm thụ hình ảnh', questionCount: 10, timeLimitSec: 240, questionFilterOffset: 0, badgeIcon: 'Flower2',
  },
  {
    id: 'g2-2', unitId: 2, orderInUnit: 2,
    title: 'Bức tranh thu Quỳ Châu – Đỗ Phủ',
    subtitle: 'Đối chiếu phiên âm – dịch nghĩa và bút pháp tả cảnh ngụ tình',
    mode: 'evidence_court', modeLabel: 'Giải mã nhãn tự', questionCount: 10, timeLimitSec: 240, questionFilterOffset: 10, badgeIcon: 'Wind',
  },
  {
    id: 'g2-3', unitId: 2, orderInUnit: 3,
    title: 'Nhạc điệu Mùa xuân chín',
    subtitle: 'Khám phá ẩn dụ chuyển đổi cảm giác, từ láy và mạch cảm xúc Hàn Mặc Tử',
    mode: 'quiz_arena', modeLabel: 'Đấu trường thơ ca', questionCount: 10, timeLimitSec: 220, questionFilterOffset: 20, badgeIcon: 'Sun',
  },
  {
    id: 'g2-4', unitId: 2, orderInUnit: 4,
    title: 'Bản hòa âm Tiếng thu & Cánh đồng',
    subtitle: 'Thử thách tốc độ với phê bình thơ Chu Văn Sơn và cấu tứ thơ tự do',
    mode: 'speed_blitz', modeLabel: 'Thử thách tốc độ', questionCount: 10, timeLimitSec: 180, questionFilterOffset: 30, badgeIcon: 'Music',
  },
  {
    id: 'g2-5', unitId: 2, orderInUnit: 5,
    title: 'Săn lỗi dùng từ & So sánh thi phẩm',
    subtitle: 'Sửa lỗi trật tự từ và so sánh phong cách thơ phương Đông – Thơ mới',
    mode: 'error_hunter', modeLabel: 'Săn lỗi ngôn từ', questionCount: 10, timeLimitSec: 240, questionFilterOffset: 40, badgeIcon: 'Sparkles',
  },

  // BÀI 3 (5 trò chơi)
  {
    id: 'g3-1', unitId: 3, orderInUnit: 1,
    title: 'Bia đá Văn Miếu: Sơ đồ lập luận',
    subtitle: 'Giải mã luận đề "Hiền tài là nguyên khí của quốc gia" của Thân Nhân Trung',
    mode: 'timeline_master', modeLabel: 'Chuỗi lập luận', questionCount: 10, timeLimitSec: 240, questionFilterOffset: 0, badgeIcon: 'Landmark',
  },
  {
    id: 'g3-2', unitId: 3, orderInUnit: 2,
    title: 'Đồng cảm & Lao động chữ nghĩa',
    subtitle: 'Đối thoại tư tưởng cùng Phong Tử Khải, Lê Đạt và Nguyễn Thị Hậu',
    mode: 'quiz_arena', modeLabel: 'Đấu trường nghị luận', questionCount: 10, timeLimitSec: 240, questionFilterOffset: 10, badgeIcon: 'HeartHandshake',
  },
  {
    id: 'g3-3', unitId: 3, orderInUnit: 3,
    title: 'Phân biệt Lí lẽ – Bằng chứng & Liên kết',
    subtitle: 'Săn lỗi mạch lạc, phép nối, phép thế và lỗi lạc chủ đề trong đoạn văn',
    mode: 'error_hunter', modeLabel: 'Săn lỗi mạch lạc', questionCount: 10, timeLimitSec: 220, questionFilterOffset: 20, badgeIcon: 'Link2',
  },
  {
    id: 'g3-4', unitId: 3, orderInUnit: 4,
    title: 'Nghệ thuật thuyết phục & Tranh biện',
    subtitle: 'Kĩ thuật viết bài luận thuyết phục và đối thoại phản biện văn minh',
    mode: 'speed_blitz', modeLabel: 'Phản xạ tranh biện', questionCount: 10, timeLimitSec: 180, questionFilterOffset: 30, badgeIcon: 'MessageSquare',
  },
  {
    id: 'g3-5', unitId: 3, orderInUnit: 5,
    title: 'Đấu trường Tư duy phản biện số',
    subtitle: 'Nhận diện ngụy biện, chọn bằng chứng xác thực và làm chủ AI có trách nhiệm',
    mode: 'compare_duel', modeLabel: 'Phản biện đỉnh cao', questionCount: 10, timeLimitSec: 240, questionFilterOffset: 40, badgeIcon: 'ShieldCheck',
  },

  // BÀI 4 (5 trò chơi)
  {
    id: 'g4-1', unitId: 4, orderInUnit: 1,
    title: 'Cổng Xkê thành Tơ-roa',
    subtitle: 'Phân tích bi kịch danh dự và tình yêu gia đình của Héc-to & Ăng-đrô-mác',
    mode: 'quiz_arena', modeLabel: 'Đấu trường sử thi', questionCount: 10, timeLimitSec: 240, questionFilterOffset: 0, badgeIcon: 'Shield',
  },
  {
    id: 'g4-2', unitId: 4, orderInUnit: 2,
    title: 'Hành trình Đăm Săn vượt Rừng Sáp Đen',
    subtitle: 'Theo dấu tù trưởng Đăm Săn qua buôn Đăm Par Kvây tới nhà Nữ Thần Mặt Trời',
    mode: 'timeline_master', modeLabel: 'Hành trình anh hùng', questionCount: 10, timeLimitSec: 240, questionFilterOffset: 10, badgeIcon: 'Sun',
  },
  {
    id: 'g4-3', unitId: 4, orderInUnit: 3,
    title: 'Sử thi Đăm Săn & Văn hóa Đắk Lắk',
    subtitle: 'Phân biệt không gian sử thi với nhà dài, cồng chiêng, thổ cẩm đời thực',
    mode: 'compare_duel', modeLabel: 'Sử thi vs Đời thực', questionCount: 10, timeLimitSec: 220, questionFilterOffset: 20, badgeIcon: 'MapPin',
  },
  {
    id: 'g4-4', unitId: 4, orderInUnit: 4,
    title: 'Trích dẫn, Cước chú & Dấu tỉnh lược',
    subtitle: 'Thực hành chuẩn liêm chính học thuật và cấu trúc báo cáo nghiên cứu',
    mode: 'error_hunter', modeLabel: 'Chuẩn học thuật', questionCount: 10, timeLimitSec: 200, questionFilterOffset: 30, badgeIcon: 'BookMarked',
  },
  {
    id: 'g4-5', unitId: 4, orderInUnit: 5,
    title: 'Hội ngộ 3 nền sử thi: Hy Lạp – Ê-đê – Ấn Độ',
    subtitle: 'So sánh Héc-to, Đăm Săn và Ra-ma – Xi-ta ở mức Vận dụng cao',
    mode: 'speed_blitz', modeLabel: 'Đại chiến sử thi', questionCount: 10, timeLimitSec: 210, questionFilterOffset: 40, badgeIcon: 'Trophy',
  },

  // BÀI 5 (5 trò chơi)
  {
    id: 'g5-1', unitId: 5, orderInUnit: 1,
    title: 'Chiếu chèo sân đình: Xuý Vân giả dại',
    subtitle: 'Giải mã quạt giấy ước lệ, tiếng đế, điệu Con gà rừng và Hát ngược',
    mode: 'quote_match', modeLabel: 'Giải mã chiếu chèo', questionCount: 10, timeLimitSec: 240, questionFilterOffset: 0, badgeIcon: 'Theater',
  },
  {
    id: 'g5-2', unitId: 5, orderInUnit: 2,
    title: 'Tiếng cười trào phúng Huyện đường',
    subtitle: 'Lật tẩy thủ pháp tự xưng danh và bộ mặt Tri huyện – Đề lại',
    mode: 'evidence_court', modeLabel: 'Công đường trào phúng', questionCount: 10, timeLimitSec: 240, questionFilterOffset: 10, badgeIcon: 'Gavel',
  },
  {
    id: 'g5-3', unitId: 5, orderInUnit: 3,
    title: 'Nhà thủy đình & Múa rối nước',
    subtitle: 'Khám phá Chú Tễu, kĩ thuật sào dây ngầm và văn bản thông tin tổng hợp',
    mode: 'quiz_arena', modeLabel: 'Di sản mặt nước', questionCount: 10, timeLimitSec: 220, questionFilterOffset: 20, badgeIcon: 'Waves',
  },
  {
    id: 'g5-4', unitId: 5, orderInUnit: 4,
    title: 'Sân khấu dân gian & Báo cáo văn hóa',
    subtitle: 'Phân biệt Chèo – Tuồng đồ – Tuồng thầy và kĩ năng lắng nghe phản hồi',
    mode: 'compare_duel', modeLabel: 'Chèo vs Tuồng', questionCount: 10, timeLimitSec: 200, questionFilterOffset: 30, badgeIcon: 'Drama',
  },
  {
    id: 'g5-5', unitId: 5, orderInUnit: 5,
    title: 'Đấu trường Tổng ôn Học kì I (5 Bài SGK)',
    subtitle: 'Chinh phục tổng hợp 5 thể loại, 4 nhóm tiếng Việt và 4 Không – 3 Bắt buộc',
    mode: 'speed_blitz', modeLabel: 'Tổng ôn Học kì I', questionCount: 10, timeLimitSec: 240, questionFilterOffset: 40, badgeIcon: 'Crown',
  },
];

export function getQuestionsForGame(game: LiteraryGame): SgkQuestion[] {
  const unitQuestions = ALL_250_QUESTIONS.filter((q) => q.unitId === game.unitId);
  return unitQuestions.slice(game.questionFilterOffset, game.questionFilterOffset + game.questionCount);
}
