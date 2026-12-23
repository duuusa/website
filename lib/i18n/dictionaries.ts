import type { Locale } from "./config";

export type Dictionary = {
  meta: {
    title: string;
    description: string;
    keywords: string[];
  };
  home: {
    logoAlt: string;
    name: string;
    location: string;
    bio: string[];
    links: {
      resume: string;
      linkedin: string;
    };
  };
};

const en: Dictionary = {
  meta: {
    title: "Clément Duvivier",
    description:
      "Clément Duvivier — Product Owner at Dipeeo, developer, designer, and photographer based in Paris, France.",
    keywords: [
      "Clément Duvivier",
      "Product Owner",
      "Paris",
      "product management",
      "developer",
      "designer",
      "photographer",
    ],
  },
  home: {
    logoAlt: "Clément Duvivier signature logo",
    name: "Clément Duvivier",
    location: "Paris, France",
    bio: [
      "I have always been fascinated by computer science. I started with web development, and through my first experiences discovered a passion for product. I completed my studies with a Master’s in Product Management at HETIC, graduating at the end of 2025.",
      "I am currently Product Owner at Dipeeo, a freelance developer & designer, and an amateur photographer.",
    ],
    links: {
      resume: "Resume",
      linkedin: "LinkedIn",
    },
  },
};

const fr: Dictionary = {
  meta: {
    title: "Clément Duvivier",
    description:
      "Clément Duvivier — Product Owner chez Dipeeo, développeur, designer et photographe amateur, basé à Paris.",
    keywords: [
      "Clément Duvivier",
      "Product Owner",
      "Paris",
      "product management",
      "développeur",
      "designer",
      "photographe",
    ],
  },
  home: {
    logoAlt: "Logo signature de Clément Duvivier",
    name: "Clément Duvivier",
    location: "Paris, France",
    bio: [
      "J’ai toujours été fasciné par l’informatique en général. J’ai commencé mes études par du développement web et c’est au cours de mes premières expériences que je me suis découvert une passion pour le monde du produit. J’ai donc terminé mon parcours scolaire par un Master en Product Management à HETIC pour lequel j’ai obtenu mon diplôme en fin d’année 2025.",
      "Actuellement Product Owner chez Dipeeo, développeur & designer freelance mais aussi photographe amateur.",
    ],
    links: {
      resume: "CV",
      linkedin: "LinkedIn",
    },
  },
};

const ja: Dictionary = {
  meta: {
    title: "Clément Duvivier",
    description:
      "Clément Duvivier — パリを拠点とする Dipeeo のプロダクトオーナー、開発者、デザイナー、写真家。",
    keywords: [
      "Clément Duvivier",
      "プロダクトオーナー",
      "パリ",
      "プロダクトマネジメント",
      "開発者",
      "デザイナー",
      "写真家",
    ],
  },
  home: {
    logoAlt: "Clément Duvivier のサイン風ロゴ",
    name: "Clément Duvivier",
    location: "Paris, France",
    bio: [
      "私はもともとコンピュータサイエンス全般に強い関心を持っていました。ウェブ開発から学びを始め、最初の経験を通じてプロダクトの世界への情熱を見つけました。HETIC でプロダクトマネジメントの修士号を取得し、2025年末に卒業しました。",
      "現在は Dipeeo のプロダクトオーナーとして働きながら、フリーランスの開発者・デザイナー、そしてアマチュア写真家でもあります。",
    ],
    links: {
      resume: "履歴書",
      linkedin: "LinkedIn",
    },
  },
};

const zh: Dictionary = {
  meta: {
    title: "Clément Duvivier",
    description:
      "Clément Duvivier — 现居巴黎，Dipeeo 产品负责人、开发者、设计师与摄影爱好者。",
    keywords: [
      "Clément Duvivier",
      "产品负责人",
      "巴黎",
      "产品管理",
      "开发者",
      "设计师",
      "摄影师",
    ],
  },
  home: {
    logoAlt: "Clément Duvivier 签名风格标志",
    name: "Clément Duvivier",
    location: "Paris, France",
    bio: [
      "我一直对计算机科学充满兴趣。我从 Web 开发开始学习，并在早期经历中发现了自己对产品世界的热情。我在 HETIC 完成了产品管理硕士课程，并于 2025 年底毕业。",
      "我目前是 Dipeeo 的产品负责人，同时也是自由职业开发者与设计师，以及业余摄影师。",
    ],
    links: {
      resume: "简历",
      linkedin: "LinkedIn",
    },
  },
};

export const dictionaries: Record<Locale, Dictionary> = { en, fr, ja, zh };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
