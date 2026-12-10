import variants from "./campaignVariants.json";

export type CampaignCategory = "poster" | "guide" | "students";

export interface CampaignAsset {
  id: string;
  file: string;
  category: CampaignCategory;
  titleVi: string;
  titleEn: string;
  captionVi: string;
  captionEn: string;
  aspect: "wide" | "landscape" | "portrait" | "square";
  /**
   * CSS object-position for cropped thumbnails, when the subject is off-centre
   * (the wide card photos keep their subject on the right). The lightbox always
   * shows the whole image.
   */
  focus?: string;
  href?: string;
}

export const SURVEY_URL = "https://forms.gle/S7DkTXp4hMgwZwic8";

export const CAMPAIGN_MEDIA: readonly CampaignAsset[] = [
  {
    id: "survey-popcorn",
    file: "card-survey-popcorn.webp",
    category: "guide",
    titleVi: "Khảo sát tìm hiểu về Não bỏng ngô",
    titleEn: "Popcorn Brain Awareness Survey",
    captionVi:
      "Cùng tìm hiểu nhận thức, thói quen dùng thiết bị số và mức độ tập trung của học sinh.",
    captionEn:
      "Join the student survey on digital habits and everyday focus.",
    aspect: "wide",
    focus: "85% 50%",
    href: SURVEY_URL,
  },
  {
    id: "card-what-to-know",
    file: "card-what-to-know.webp",
    category: "guide",
    titleVi: "Não bỏng ngô — Điều các bạn cần biết",
    titleEn: "Popcorn Brain — What Students Should Know",
    captionVi:
      "Minh họa một cảnh quen thuộc: thông báo và video ngắn liên tục kéo sự chú ý ra khỏi trang vở đang mở.",
    captionEn:
      "A familiar scene: a steady stream of notifications and short videos pulls attention away from the open notebook.",
    aspect: "wide",
    focus: "88% 50%",
  },
  {
    id: "card-reset-guide",
    file: "card-reset-guide.webp",
    category: "guide",
    titleVi: "Tắt nhịp xao nhãng, bật chế độ tập trung",
    titleEn: "Switch Off Distraction, Turn On Focus",
    captionVi:
      "Chọn một nhiệm vụ trên giấy, úp điện thoại vào khay rồi học trọn 20 phút — nhịp của phiên 20 phút tập trung vàng.",
    captionEn:
      "Pick one paper task, put the phone face-down in a tray, then study for a full 20 minutes: the rhythm of a Golden 20 session.",
    aspect: "wide",
    focus: "90% 50%",
  },
  {
    id: "students-library-reading",
    file: "students-library-reading.jpg",
    category: "students",
    titleVi: "Giờ đọc sách sâu tại thư viện THCS Đồng Giao",
    titleEn: "Deep Reading Hour at Dong Giao Library",
    captionVi:
      "Học sinh hưởng ứng Ngày Sách và Văn hóa đọc Việt Nam — rèn luyện sự bền bỉ của tư duy.",
    captionEn:
      "Students practicing distraction-free reading together in the school library.",
    aspect: "landscape",
  },
  {
    id: "students-library-wisdom",
    file: "students-library-wisdom.jpg",
    category: "students",
    titleVi: "Đọc sách là nuôi dưỡng trí tuệ",
    titleEn: "Reading Nourishes the Mind",
    captionVi:
      "Không gian tự đọc yên tĩnh, không điện thoại — nơi các bạn cùng nhau tạo thói quen đọc sâu.",
    captionEn:
      "A calm phone-free reading room where students build daily study endurance.",
    aspect: "landscape",
  },
  {
    id: "students-standee-2",
    file: "students-standee-2.jpg",
    category: "students",
    titleVi: "Học sinh tìm hiểu về Não quá tải vì màn hình",
    titleEn: "Students Exploring Screen Overload Poster",
    captionVi:
      "Các bạn học sinh thảo luận trực tiếp tại sân trường về thông điệp Giảm lướt — Tăng tập trung.",
    captionEn:
      "Students discussing screen-overload cues together in the school courtyard.",
    aspect: "portrait",
  },
  {
    id: "students-standee-3",
    file: "students-standee-3.jpg",
    category: "students",
    titleVi: "Nhận diện Não bỏng ngô tại sân trường",
    titleEn: "Spotting Popcorn Brain on Campus",
    captionVi:
      "Thông điệp Nghỉ màn hình — Tập trung hơn — Sử dụng công nghệ thông minh lan tỏa giờ ra chơi.",
    captionEn:
      "Campus display encouraging screen breaks and mindful study technology.",
    aspect: "portrait",
  },
  {
    id: "students-standee-1",
    file: "students-standee-1.jpg",
    category: "students",
    titleVi: "Tìm hiểu biểu hiện và tác hại của Bỏng ngô",
    titleEn: "Learning the Signs of Popcorn Brain",
    captionVi:
      "Nhóm học sinh cùng đọc bảng thông tin về biểu hiện dễ phân tán và cách điều chỉnh thói quen.",
    captionEn:
      "Students reviewing signs of attention fatigue between classes.",
    aspect: "portrait",
  },
  {
    id: "students-standee-4",
    file: "students-standee-4.jpg",
    category: "students",
    titleVi: "Góc tuyên truyền trực quan giờ ra chơi",
    titleEn: "Visual Campaign Corner During Recess",
    captionVi:
      "Hoạt động tuyên truyền sinh động giúp học sinh tự nhận biết thói quen dùng thiết bị của bản thân.",
    captionEn:
      "Peer-led recess discussions around the school campaign posters.",
    aspect: "portrait",
  },
  {
    id: "banner-yard",
    file: "campaign-banner-yard.jpg",
    category: "poster",
    titleVi: "THCS Đồng Giao · Popcorn Brain Reset",
    titleEn: "Dong Giao Secondary · Popcorn Brain Reset",
    captionVi:
      "Lễ phát động toàn trường: Giảm sao nhãng — Tăng tập trung — Làm chủ công nghệ.",
    captionEn:
      "School-wide launch assembly: Reduce distraction, deepen focus, master technology.",
    aspect: "wide",
  },
  {
    id: "poster-20min-golden",
    file: "poster-20min-golden.jpg",
    category: "poster",
    titleVi: "20 phút tập trung vàng · Focus Buddy Bot",
    titleEn: "20 Golden Focus Minutes · Focus Buddy Bot",
    captionVi:
      "Thử thách 20 phút tập trung trọn vẹn kết hợp công cụ hẹn giờ và trợ lý AI học tập.",
    captionEn:
      "A 20-minute deep-focus challenge powered by the study timer and AI tutor.",
    aspect: "portrait",
  },
  {
    id: "poster-detox",
    file: "poster-popcorn-detox.jpg",
    category: "poster",
    titleVi: "Chiến dịch Popcorn Brain Detox",
    titleEn: "Popcorn Brain Detox Campaign",
    captionVi:
      "24h Không Bỏng Ngô, nhật ký đọc sâu và bài tập tương tác giúp rèn luyện sự tập trung.",
    captionEn:
      "24h screen detox, deep reading journal, and focus quizzes for students.",
    aspect: "portrait",
  },
  {
    id: "poster-three-pillars",
    file: "poster-three-pillars.jpg",
    category: "poster",
    titleVi: "Mô hình Ba nhà đồng hành",
    titleEn: "Three-Pillar Partnership Model",
    captionVi:
      "Nhà trường — Gia đình — Học sinh cùng xây dựng hành trình tập trung số 5 bước.",
    captionEn:
      "School, family, and students working together across five structured steps.",
    aspect: "portrait",
  },
  {
    id: "poster-digital-footprint",
    file: "poster-digital-footprint.jpg",
    category: "poster",
    titleVi: "Bộ chỉ số Popcorn Brain & Dấu chân số",
    titleEn: "Popcorn Brain & Digital Footprint Index",
    captionVi:
      "5 tiêu chí tự đánh giá: Duy trì chú ý, Kiểm soát sao nhãng, Đọc sâu, Kiên trì và Tự chủ thiết bị.",
    captionEn:
      "Five self-check pillars covering sustained attention, deep reading, and device control.",
    aspect: "portrait",
  },
  {
    id: "poster-fanpage-launch",
    file: "poster-fanpage-launch.jpg",
    category: "poster",
    titleVi: "Ra mắt không gian Popcorn Brain Reset",
    titleEn: "Popcorn Brain Reset Community Launch",
    captionVi:
      "Cùng nhận diện Não bỏng ngô, rèn đọc sâu và chia sẻ bí quyết dùng công nghệ lành mạnh.",
    captionEn:
      "Spot Popcorn Brain, practice deep reading, and share healthy digital habits.",
    aspect: "square",
  },
  {
    id: "family-digital-rules",
    file: "family-digital-rules.jpg",
    category: "guide",
    titleVi: "Quy tắc gia đình số · 5 Không – 5 Có",
    titleEn: "Family Digital Rules · 5 Don'ts – 5 Dos",
    captionVi:
      "Phiếu cam kết của Giải pháp 4: cha mẹ và con cùng ký, cùng thực hiện mỗi ngày.",
    captionEn:
      "The Solution 4 family form: parents and students sign it and follow it every day.",
    aspect: "portrait",
  },
  {
    id: "focused-study-pledge",
    file: "focused-study-pledge.jpg",
    category: "guide",
    titleVi: "Cam kết học tập tập trung",
    titleEn: "Focused Study Pledge",
    captionVi:
      "Làm chủ sự chú ý – Học hiệu quả hơn – Phát triển bản thân mỗi ngày!",
    captionEn:
      "Own your attention, learn better and grow every day.",
    aspect: "portrait",
  },
] as const;

export function campaignUrl(file: string, base: string = import.meta.env.BASE_URL || "/"): string {
  const cleanBase = base.endsWith("/") ? base : `${base}/`;
  return `${cleanBase}assets/campaign/${file}`;
}

type Variant = { width: number; height: number; variants: number[] };
const VARIANTS = variants as Record<string, Variant>;

/** Intrinsic size of a campaign file, so the browser can reserve its box before it loads. */
export function campaignSize(file: string): { width: number; height: number } | undefined {
  const entry = VARIANTS[file];
  return entry && { width: entry.width, height: entry.height };
}

/**
 * srcset for a campaign file: the WebP copies made by scripts/campaign-images.py
 * (public/assets/campaign/w) plus the original at its own width. Undefined when
 * the file has no smaller copies, so callers fall back to plain src.
 */
export function campaignSrcSet(file: string, base: string = import.meta.env.BASE_URL || "/"): string | undefined {
  const entry = VARIANTS[file];
  if (!entry?.variants.length) return undefined;
  const stem = file.replace(/\.[^.]+$/, "");
  return [
    ...entry.variants.map((w) => `${campaignUrl(`w/${stem}-${w}.webp`, base)} ${w}w`),
    `${campaignUrl(file, base)} ${entry.width}w`,
  ].join(", ");
}

/** Props for an <img> showing a campaign file at the given layout size. */
export function campaignImgProps(file: string, sizes: string) {
  const size = campaignSize(file);
  return {
    src: campaignUrl(file),
    srcSet: campaignSrcSet(file),
    sizes,
    width: size?.width,
    height: size?.height,
  };
}

export function getCampaignAsset(id: string): CampaignAsset {
  return CAMPAIGN_MEDIA.find((item) => item.id === id) ?? CAMPAIGN_MEDIA[0];
}
