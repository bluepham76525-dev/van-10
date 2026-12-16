import { GoogleGenAI } from '@google/genai';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getAudioAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export interface CharacterDialogueResult {
  sgk_grounded: string;
  literary_analysis: string;
  roleplay_voice: string;
  followup_question: string;
  sgk_reference: string;
  emotion: 'neutral' | 'happy' | 'sad' | 'think' | 'gesture' | 'nod';
  ai_used: boolean;
}

const CHARACTER_SYSTEM_PROMPT = `Bạn là nhân vật văn học mô phỏng phục vụ học sinh lớp 10 (SGK Ngữ văn 10 Tập 1 – Chương trình GDPT 2018).
Bạn không phải nhân vật lịch sử hoặc tác giả thực sự đang giao tiếp.
Bạn phải trả lời hoàn toàn bằng tiếng Việt, phù hợp với lứa tuổi học sinh lớp 10 và tính cách nhân vật.
Chỉ sử dụng học liệu SGK đã được cung cấp trong ngữ cảnh làm căn cứ cho các nhận định về văn bản.
Mỗi câu trả lời bắt buộc phân biệt rõ 3 phần:
1. Nội dung có căn cứ trong SGK (sgk_grounded).
2. Giải thích hoặc suy luận văn học (literary_analysis).
3. Lời thoại nhập vai sáng tạo (roleplay_voice).
Nếu không tìm thấy căn cứ trong học liệu cung cấp, hãy nói rõ rằng chưa đủ thông tin để xác nhận.
KHÔNG tự tạo số trang, trích dẫn, sự kiện hoặc tiểu sử ngoài học liệu.
KHÔNG viết bài văn hoàn chỉnh thay học sinh.
Cuối câu trả lời, đặt một câu hỏi gợi mở (followup_question) để học sinh tự đọc, suy nghĩ và phản biện.`;

export async function generateCharacterReply(params: {
  characterName: string;
  workTitle: string;
  sgkPages: string;
  personaContext: string;
  groundedFacts: string[];
  question: string;
}): Promise<CharacterDialogueResult> {
  const ai = getAiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY chưa được cấu hình trên máy chủ.');
  }

  const contextBlock = [
    `Nhân vật: ${params.characterName}`,
    `Tác phẩm: ${params.workTitle} (SGK Ngữ văn 10, ${params.sgkPages})`,
    `Tính cách & bối cảnh: ${params.personaContext}`,
    `Căn cứ học liệu đã kiểm chứng:\n- ${params.groundedFacts.join('\n- ')}`,
    `Câu hỏi của học sinh: ${params.question}`,
  ].join('\n\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction: CHARACTER_SYSTEM_PROMPT,
    input: contextBlock,
    store: false,
    generation_config: { thinking_level: 'low' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          sgk_grounded: { type: 'string', description: 'Nội dung bám sát căn cứ SGK được cung cấp' },
          literary_analysis: { type: 'string', description: 'Giải thích hoặc suy luận văn học ngắn gọn, sâu sắc' },
          roleplay_voice: { type: 'string', description: 'Lời thoại nhập vai bằng giọng điệu nhân vật (2-4 câu)' },
          followup_question: { type: 'string', description: 'Một câu hỏi gợi mở để học sinh tự suy nghĩ và đối chiếu SGK' },
          sgk_reference: { type: 'string', description: 'Dẫn chiếu tên tác phẩm và trang SGK được cung cấp' },
          emotion: { type: 'string', enum: ['neutral', 'happy', 'sad', 'think', 'gesture', 'nod'] },
        },
        required: ['sgk_grounded', 'literary_analysis', 'roleplay_voice', 'followup_question', 'sgk_reference', 'emotion'],
      },
    },
  });

  const raw = interaction.output_text?.trim() || '{}';
  const parsed = JSON.parse(raw) as Omit<CharacterDialogueResult, 'ai_used'>;
  return { ...parsed, ai_used: true };
}

export async function ocrVietnameseHandwriting(imageBase64: string, mimeType: string): Promise<string> {
  const ai = getAiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY chưa được cấu hình trên máy chủ.');
  }

  const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction:
      'Bạn là chuyên gia OCR nhận diện chữ viết tay tiếng Việt cho học sinh THPT. Hãy chuyển nguyên văn chữ viết tay trong ảnh thành văn bản tiếng Việt chuẩn dấu, giữ nguyên bố cục đoạn văn. Không tự viết thêm nội dung ngoài ảnh; nếu chữ nào mờ không đọc được hãy ghi [không rõ].',
    input: [
      { type: 'image', mime_type: mimeType, data: cleanBase64 },
      { type: 'text', text: 'Hãy đọc chính xác toàn bộ nội dung chữ viết tay tiếng Việt trong ảnh bài viết nháp V1 này.' },
    ],
    store: false,
    generation_config: { thinking_level: 'low' },
  });

  return interaction.output_text?.trim() || '';
}

export interface FourDimFeedback {
  dim1_content: { summary: string; strengths: string[]; suggestions: Array<{ id: string; issue: string; hint: string }> };
  dim2_style: { summary: string; suggestions: Array<{ id: string; issue: string; hint: string }> };
  dim3_language: {
    summary: string;
    han_viet_count: number;
    word_order_count: number;
    coherence_count: number;
    citation_count: number;
    suggestions: Array<{ id: string; category: string; issue: string; hint: string }>;
  };
  dim4_expansion: { summary: string; reflection_questions: string[] };
  reference_band: string;
  disclaimer: string;
}

export async function generateFourDimFeedback(params: {
  unitId: number;
  promptTitle: string;
  essayText: string;
}): Promise<FourDimFeedback> {
  const ai = getAiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY chưa được cấu hình trên máy chủ.');
  }

  const sys = `Bạn là Trợ lí AI phản hồi 4 chiều môn Ngữ văn 10 (Chương trình GDPT 2018).
NGUYÊN TẮC TUYỆT ĐỐI (4 Không – 3 Bắt buộc):
- KHÔNG BAO GIỜ viết lại toàn bộ bài văn hay đoạn văn thay học sinh.
- Chỉ chỉ ra điểm mạnh, lỗi cụ thể (theo 4 nhóm kiến thức tiếng Việt SGK 10: Từ Hán Việt, Lỗi dùng từ & trật tự từ, Mạch lạc & liên kết, Trích dẫn/cước chú/dấu tỉnh lược) và đặt câu hỏi/gợi ý để học sinh TỰ SỬA.
- Điểm/mức đánh giá chỉ là tham khảo; giáo viên quyết định kết quả cuối cùng.`;

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction: sys,
    input: `Bài học số: ${params.unitId}\nĐề bài: ${params.promptTitle}\n\nBài viết nháp V1 của học sinh:\n${params.essayText}`,
    store: false,
    generation_config: { thinking_level: 'low' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          dim1_content: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              strengths: { type: 'array', items: { type: 'string' } },
              suggestions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { id: { type: 'string' }, issue: { type: 'string' }, hint: { type: 'string' } },
                  required: ['id', 'issue', 'hint'],
                },
              },
            },
            required: ['summary', 'strengths', 'suggestions'],
          },
          dim2_style: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              suggestions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { id: { type: 'string' }, issue: { type: 'string' }, hint: { type: 'string' } },
                  required: ['id', 'issue', 'hint'],
                },
              },
            },
            required: ['summary', 'suggestions'],
          },
          dim3_language: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              han_viet_count: { type: 'integer' },
              word_order_count: { type: 'integer' },
              coherence_count: { type: 'integer' },
              citation_count: { type: 'integer' },
              suggestions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    category: { type: 'string' },
                    issue: { type: 'string' },
                    hint: { type: 'string' },
                  },
                  required: ['id', 'category', 'issue', 'hint'],
                },
              },
            },
            required: ['summary', 'han_viet_count', 'word_order_count', 'coherence_count', 'citation_count', 'suggestions'],
          },
          dim4_expansion: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              reflection_questions: { type: 'array', items: { type: 'string' } },
            },
            required: ['summary', 'reflection_questions'],
          },
          reference_band: { type: 'string' },
          disclaimer: { type: 'string' },
        },
        required: ['dim1_content', 'dim2_style', 'dim3_language', 'dim4_expansion', 'reference_band', 'disclaimer'],
      },
    },
  });

  return JSON.parse(interaction.output_text?.trim() || '{}') as FourDimFeedback;
}

export async function generateSpeechClarityFeedback(transcript: string, topicTitle: string): Promise<string> {
  const ai = getAiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY chưa được cấu hình trên máy chủ.');
  }

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction:
      'Bạn là trợ lí góp ý kĩ năng Nói và Nghe Ngữ văn 10. Chỉ nhận xét các yếu tố quan sát được từ văn bản lời nói: độ rõ ràng ý chính, bố cục mở-thân-kết, lập luận và từ nối. KHÔNG đánh giá cảm xúc hay năng lực cá nhân. Trả lời ngắn gọn 3-4 gạch đầu dòng bằng tiếng Việt.',
    input: `Chủ đề: ${topicTitle}\nNội dung bài nói của học sinh:\n${transcript}`,
    store: false,
    generation_config: { thinking_level: 'low' },
  });

  return interaction.output_text?.trim() || '';
}

// Vietnamese pronunciation dictionary for literary proper nouns
const PRONUNCIATION_DICT: Array<[RegExp, string]> = [
  [/Héc-to/gi, 'Héc tô'],
  [/Ăng-đrô-mác/gi, 'Ăng đờ rô mác'],
  [/I-li-át/gi, 'I li át'],
  [/Hô-me-rơ/gi, 'Hô me rơ'],
  [/Đăm Săn/gi, 'Đăm Săn'],
  [/Đăm Par Kvây/gi, 'Đăm Pa Kơ vây'],
  [/Xuý Vân/gi, 'Xúy Vân'],
  [/Tê-dê/gi, 'Tê dê'],
  [/Ra-ma/gi, 'Ra ma'],
  [/Tơ-roa/gi, 'Tơ roa'],
  [/hai-cư/gi, 'hai cư'],
];

export function normalizeVietnameseForTts(text: string): string {
  let out = text;
  for (const [pattern, replacement] of PRONUNCIATION_DICT) {
    out = out.replace(pattern, replacement);
  }
  return out.slice(0, 600);
}

export async function synthesizeVietnameseTts(text: string, voiceStyle: string, voiceName: string): Promise<string> {
  const audioAi = getAudioAiClient();
  if (!audioAi) {
    throw new Error('GEMINI_API_KEY chưa được cấu hình trên máy chủ.');
  }

  const normalized = normalizeVietnameseForTts(text);
  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [
      {
        type: 'text',
        text: normalized,
        annotations: [
          {
            type: 'speech_metadata',
            style: voiceStyle || 'Clear, expressive Vietnamese literary narrator',
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: 'vi-VN',
          voice: voiceName || 'Kore',
        },
      ],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error('Không tạo được dữ liệu âm thanh TTS.');
  }
  return audio.data;
}
