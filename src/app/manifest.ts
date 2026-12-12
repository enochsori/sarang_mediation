
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "사랑교회 말씀묵상",
    short_name: "사랑 말씀묵상",
    description: "내가 말씀을 읽고, 말씀이 나를 읽어가는 시간",
    start_url: "/",
    scope: "/",
    display: "standalone",
    lang: "ko",
    icons: [
      {
        src: "/icon1",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon2",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
