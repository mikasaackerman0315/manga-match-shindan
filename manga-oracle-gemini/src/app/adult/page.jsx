import AdultClient from "./AdultClient";

export const metadata = {
  title: "18歳以上向け漫画を探す | マンガマッチ診断",
  description: "18歳以上の方向けに、成人向け漫画をカテゴリやランキング形式で探せる別ページです。通常の漫画診断や全年齢向け漫画DBには影響しません。",
  alternates: { canonical: "/adult" },
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function AdultPage() {
  return <AdultClient />;
}
