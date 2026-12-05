/**
 * Verified press coverage for the public Media & Press page.
 *
 * Rules for adding an entry:
 * - Open the original article and copy the headline exactly as published.
 * - Use the publication date shown on the article itself.
 * - Write an original short summary; never paste article paragraphs.
 * - Do not copy newspaper photos or screenshots without a licence.
 * - Coverage is reporting, not endorsement; never imply otherwise.
 */
export type PressItem = {
  id: string;
  /**
   * "coverage" = reporting about Dr. Abeer; "column" = an article she wrote for the publication;
   * "tv" = a television segment she took part in (url points to the video).
   */
  kind: "coverage" | "column" | "tv";
  publication: string;
  /** Exact headline as published, in the article's own language. */
  headline: string;
  headlineLang: "en" | "ar";
  /** ISO date (YYYY-MM-DD) as shown on the article. */
  date: string;
  /** Optional text shown instead of the formatted date, when only an approximate date is known. */
  dateDisplay?: { en: string; ar: string };
  author?: string;
  url: string;
  summary: { en: string; ar: string };
};

export const pressItems: PressItem[] = [
  {
    id: "alwatan-2026-10-19",
    kind: "column",
    publication: "Al-Watan (Kuwait)",
    headline: "الذكاء الاصطناعي في المؤسسات: الابتكار يحتاج إلى حوكمة",
    headlineLang: "ar",
    date: "2026-10-19",
    author: "د. عبير صالح الشمري",
    url: "https://alwatan.kuwait.tt/articledetails.aspx?id=835111&writerid=498",
    summary: {
      en: "An opinion column by Dr. Abeer on governing AI inside organizations. It argues that risk depends on the specific use case, that data protection starts before anything is typed into an AI tool, that persuasive outputs still need qualified human review, and that AI governance is a shared responsibility across business, security, legal, and HR teams.",
      ar: "مقال رأي بقلم د. عبير حول حوكمة الذكاء الاصطناعي داخل المؤسسات. يوضح أن المخاطر تختلف باختلاف حالة الاستخدام، وأن حماية البيانات تبدأ قبل إدخالها في الأداة، وأن المخرجات المقنعة تحتاج إلى مراجعة بشرية مؤهلة، وأن الحوكمة مسؤولية مشتركة بين الإدارات المستفيدة والأمن السيبراني والجهات القانونية والموارد البشرية.",
    },
  },
  {
    id: "kuwait-times-2026-10-25",
    kind: "coverage",
    publication: "Kuwait Times",
    headline: "Expert launches CyberAbeer initiative to bring cybersecurity within reach",
    headlineLang: "en",
    date: "2026-10-25",
    author: "Faten Omar",
    url: "https://kuwaittimes.com/article/52369/kuwait/expert-launches-cyberabeer-initiative-to-bring-cybersecurity-within-reach/",
    summary: {
      en: "An interview on the launch of the CyberAbeer Initiative and its goal of making cybersecurity and governance more accessible to individuals and organizations. The conversation covers responsible AI use at work, the organizational gaps Dr. Abeer encounters most often, and next steps for the AEGIS governance platform.",
      ar: "مقابلة حول إطلاق مبادرة CyberAbeer وهدفها في تقريب الأمن السيبراني والحوكمة من الأفراد والمؤسسات. تتناول المقابلة الاستخدام المسؤول للذكاء الاصطناعي في بيئة العمل، وأبرز الثغرات التنظيمية التي تصادفها د. عبير، والخطوات القادمة لمنصة AEGIS للحوكمة.",
    },
  },
  {
    id: "ktv2-stay-safe-cia-triad-2022",
    kind: "tv",
    publication: "KTV2 (Kuwait TV Channel 2)",
    headline: "Stay Safe: The CIA Triad of Cybersecurity",
    headlineLang: "en",
    // Aired around August 2022; exact day not recorded.
    date: "2022-08-01",
    dateDisplay: { en: "August 2022", ar: "أغسطس 2022" },
    url: "https://youtu.be/3OmZTI2wMYw",
    summary: {
      en: "An episode of Stay Safe, a daily English-language awareness program on Kuwait TV Channel 2, in which Dr. Abeer explains the three core principles of information security: confidentiality keeps data private, integrity keeps it accurate and unaltered, and availability keeps it accessible when it is needed.",
      ar: "حلقة من برنامج Stay Safe، وهو برنامج توعوي يومي باللغة الإنجليزية على القناة الثانية في تلفزيون الكويت، تشرح فيها د. عبير المبادئ الثلاثة الأساسية لأمن المعلومات: السرية التي تحافظ على خصوصية البيانات، والسلامة التي تضمن دقتها وعدم التلاعب بها، والإتاحة التي تضمن الوصول إليها عند الحاجة.",
    },
  },
  {
    id: "ktv2-stay-safe-email-phishing-2022",
    kind: "tv",
    publication: "KTV2 (Kuwait TV Channel 2)",
    headline: "Stay Safe: Email Phishing",
    headlineLang: "en",
    // Aired around August 2022; exact day not recorded.
    date: "2022-08-01",
    dateDisplay: { en: "August 2022", ar: "أغسطس 2022" },
    url: "https://youtu.be/xpl_Y92eiFY",
    summary: {
      en: "An episode of Stay Safe on Kuwait TV Channel 2 in which Dr. Abeer explains how fraudulent emails try to trick people into clicking malicious links, opening harmful attachments, or giving away passwords and personal details, and which warning signs to look for, such as suspicious sender addresses, urgent or threatening language, and unexpected requests for information.",
      ar: "حلقة من برنامج Stay Safe على القناة الثانية في تلفزيون الكويت تشرح فيها د. عبير كيف تحاول رسائل البريد الإلكتروني الاحتيالية خداع الناس للنقر على روابط ضارة أو فتح مرفقات خطرة أو الإفصاح عن كلمات المرور والبيانات الشخصية، والعلامات التحذيرية التي يجب الانتباه إليها مثل عناوين المرسلين المريبة واللغة العاجلة أو المهددة والطلبات غير المتوقعة للمعلومات.",
    },
  },
];
