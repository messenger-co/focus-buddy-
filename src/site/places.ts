import { CARE_PATH } from "../care/care";
import { CASE_PATH } from "../case/path";
import { DISCORD_CHANNELS } from "../discussion/discordTypes";
import { DOORS_PATH } from "../doors/doors";

/** Where somebody can be invited to. An invitation to any other address is not shown. */
export const PLACES: readonly { title: string; places: readonly { path: string; name: string }[] }[] = [
  {
    title: "Hoạt động",
    places: [
      { path: "/tap-trung-vang", name: "20 phút tập trung vàng" },
      { path: CASE_PATH, name: "Quả chuông không người kéo" },
      { path: "/thu-thach", name: "20 phút thử thách" },
      { path: DOORS_PATH, name: "Bảy cánh cửa" },
      { path: "/popcorn-detox", name: "Popcorn Brain Detox" },
      { path: CARE_PATH, name: "Chăm Buddy" },
      { path: "/bang-xep-hang", name: "Bảng xếp hạng" },
    ],
  },
  {
    title: "Phòng thảo luận",
    places: DISCORD_CHANNELS.filter((room) => room.id !== "noi-quy").map((room) => ({ path: `/thao-luan?phong=${room.id}`, name: room.name })),
  },
];
const ALL = new Map(PLACES.flatMap((group) => group.places.map((place) => [place.path, place.name] as const)));
export const placeName = (path: string | null): string | null => (path && ALL.get(path)) || null;
