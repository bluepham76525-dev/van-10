# ASSET_LICENSES.md – Nguồn Tài Nguyên 3D, Pipeline & Giấy Phép

Tài liệu này tổng hợp minh bạch toàn bộ mô hình 3D, vật liệu thủ tục (procedural PBR), và hệ sinh thái công cụ mã nguồn mở (từ danh mục **MÔ HÌNH NGƯỜI** & GitHub tham chiếu) đang được tích hợp hoặc hỗ trợ trực tiếp trong **VĂN HỌC SỐNG 10 – AI & 3D**.

---

## 1. Tài nguyên 3D chạy trực tiếp trong ứng dụng (Zero-404 & Offline-safe)

| Nhóm tài nguyên | Công nghệ / Nguồn gốc | Giấy phép | Vị trí tích hợp |
|---|---|---|---|
| **12 Nhân vật Văn học 3D chuẩn khớp Mixamo/UniRig** | Dựng thủ tục điêu khắc (`LatheGeometry`, `TubeGeometry`, `ExtrudeGeometry`) + họa tiết dệt thủ tục (`CanvasTexture`: thổ cẩm Ê-đê, gấm lụa, họa tiết Hy Lạp, lụa Chèo) | Tự biên soạn cho dự án (MIT / Giáo dục) | `src/components/three/proceduralCharacter.ts`, `proceduralTextures.ts` |
| **3 Phong cách hiển thị 3D** (`PBR Điện ảnh`, `CozyClay Mịn`, `Hoạt hình 3D`) | Lấy cảm hứng từ **3dviz-pro-max**, **CozyClay** (`HaD0Yun/CozyClay`), và **C++ 3D Styles** (`petergpt/cpp-3d-styles`) | Tự triển khai bằng Three.js `MeshPhysicalMaterial` / `MeshToonMaterial` | `src/components/three/proceduralTextures.ts` |
| **Mô hình người chuẩn GLB trực tuyến (Tùy chọn)** | `hmthanh/3d-human-model` (`TranThiNgocTham.glb`, `Thanh.glb`) chuẩn hệ xương Mixamo (`Hips`, `Spine`, `Head`, `LeftArm`, `RightArm`...) truyền qua proxy an toàn có bộ đệm | Kho mã nguồn mở GitHub (chỉ dùng tham chiếu học tập) | `/api/assets/reference-glb/:modelId`, `src/components/three/glbHumanAdapter.ts` |
| **Nhập/Xuất tệp `.GLB` tùy chỉnh** | Hỗ trợ `GLTFLoader` & `GLTFExporter` của Three.js (tương thích Tripo → UniRig / Puppeteer / MagicArticulate → Blender MCP → glTF-Transform) | MIT (Three.js) | `src/components/three/CharacterStudio3D.tsx` |
| **Thư viện 3D, 14 Thế giới Văn học & 6 Hiện vật Đắk Lắk** | Kiến trúc PBR, cây cối cách điệu lấy cảm hứng từ **KayKit Environments** & **FreeModels**, bản đồ thư pháp & chiêng đồng thủ tục | Tự biên soạn cho dự án | `HomeLibrary3D.tsx`, `LiteraryWorld3D.tsx`, `ArtifactTurntable3D.tsx` |

---

## 2. Danh mục kho GitHub & Pipeline 3D mở rộng cho giáo viên / câu lạc bộ STEM

1. **Mô hình người 3D & Rigging tự động**:
   - `hmthanh/3d-human-model` – Mẫu nhân vật người chuẩn xương Mixamo `.glb` (tích hợp tải trực tiếp trong Xưởng Nhân vật AI 3D).
   - `Tripo-Developer/tripo-python-sdk` – Tạo lưới 3D nhân vật & đạo cụ từ ảnh/mô tả.
   - `VAST-AI-Research/UniRig` – Tự động gắn xương (auto-rig) và vẽ skin weight cho người và nhân vật văn học.
   - `Seed3D/Puppeteer`, `Seed3D/MagicArticulate`, `jasongzy/Make-It-Animatable` – Gắn xương và tạo hoạt ảnh tự động.
   - `rin-23/RobustSkinWeightsTransferCode` – Chuyển skin weight cho trang phục truyền thống (áo giao lĩnh, khố thổ cẩm).
2. **Tạo hình Blender, Tối ưu & Chuyển động**:
   - `ahujasid/blender-mcp`, `EL4CTEO/blender-skills`, `EL4CTEO/rust-blender-mcp` – Điều khiển Blender bằng AI.
   - `donmccurdy/glTF-Transform`, `zeux/meshoptimizer` – Nén mesh và tối ưu tệp `.glb` cho trình duyệt trường học.
   - `NVlabs/motionbricks` – Thư viện ghép chuyển động người 3D.
   - `domlysz/blendergis` – Nhập địa hình thực tế (địa hình cao nguyên Đắk Lắk, Hoàng thành, sông núi) vào Blender.
3. **Phong cách 3D, Cảnh quan & Giọng nói tiếng Việt**:
   - `HaD0Yun/CozyClay`, `petergpt/cpp-3d-styles`, `viettranx/3dviz-pro-max`, `MengTo/threeui` – Phong cách ánh sáng, vật liệu đất sét mịn và hoạt hình 3D.
   - `GeorgeQLe/assets-kaykit-3d-environments`, `agentkaerf/FreeModels`, `Ariescar/gobkit-free-assets` – Tham chiếu bố cục cảnh quan, cây cối, động vật cách điệu.
   - `pnnbao97/VieNeu-TTS` – Tham chiếu giải pháp tổng hợp giọng nói tiếng Việt cục bộ bổ sung bên cạnh Gemini TTS và Web Speech API.

---

## 3. Quy trình chuẩn (Pipeline) tạo thêm nhân vật văn học `.GLB`

```text
Tripo / Blender (generate_characters_bpy.py)
  → UniRig / Make-It-Animatable (tự động gắn xương chuẩn Mixamo)
  → Blender MCP (tinh chỉnh trang phục, mũ mão, đạo cụ)
  → glTF-Transform (nén gọn < 3 MB)
  → Nút "Nạp tệp .GLB" ngay trong Xưởng Nhân vật AI 3D của ứng dụng
```
