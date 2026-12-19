/**
 * Legal pages: Terms, Privacy, Refunds (John, 2026-12-19).
 *
 * DRAFT for Dr. Abeer's review. Written to match what the site really
 * does today (checked in the code on 19 Dec 2026) and what Paddle's
 * domain review asks for: a clear product description, pricing, Terms,
 * a Refund Policy and a Privacy Policy reachable from the navigation,
 * and the seller's legal name in the Terms. Not legal advice: have a
 * lawyer check before relying on it.
 *
 * Edit the facts in LEGAL (name, contact, dates) in ONE place.
 */

export type Bilingual = { en: string; ar: string };

export const LEGAL = {
  /** Seller's legal name as on the Paddle / PayPal account. CONFIRM exact spelling. */
  legalName: { en: "Abeer Alshammari", ar: "عبير الشمري" },
  tradingName: "CyberAbeer",
  country: { en: "the State of Kuwait", ar: "دولة الكويت" },
  email: "info@cyberabeer.com",
  website: "cyberabeer.com",
  /** Shown as "Last updated". */
  updated: { en: "19 December 2026", ar: "19 ديسمبر 2026" },
};

export interface LegalSection {
  heading: Bilingual;
  /** Paragraphs; a paragraph starting with "• " renders as a list item. */
  body: { en: string[]; ar: string[] };
}

export interface LegalDoc {
  slug: "terms" | "privacy" | "refund-policy";
  title: Bilingual;
  intro: Bilingual;
  sections: LegalSection[];
}

const N = LEGAL.legalName;

export const TERMS: LegalDoc = {
  slug: "terms",
  title: { en: "Terms and Conditions", ar: "الشروط والأحكام" },
  intro: {
    en: `These terms apply when you use ${LEGAL.website} and anything you buy from it. CyberAbeer is the trading name of Dr. ${N.en}, a sole proprietor based in ${LEGAL.country.en} ("CyberAbeer", "we", "us"). By using the site you agree to these terms.`,
    ar: `تنطبق هذه الشروط عند استخدامك موقع ${LEGAL.website} وأي شيء تشتريه منه. CyberAbeer هو الاسم التجاري للدكتورة ${N.ar}، وهي مالكة فردية مقرها ${LEGAL.country.ar} (ويُشار إليها بـ«CyberAbeer» أو «نحن»). باستخدامك الموقع فإنك توافق على هذه الشروط.`,
  },
  sections: [
    {
      heading: { en: "1. What we offer", ar: "1. ما الذي نقدّمه" },
      body: {
        en: [
          "Free content: Decision Labs, CTF challenges, articles, research and free self-check tools, in English and Arabic.",
          "Labs Premium (when available): a personal subscription for one learner, billed monthly or yearly, that adds premium labs and practice packs to a free account. What it includes is described on its page at the time you buy.",
          "Professional services: fixed-price sessions, reviews, workshops and pilots delivered by Dr. Abeer Alshammari, as described on each offer page or in a written quote.",
        ],
        ar: [
          "محتوى مجاني: مختبرات القرار وتحديات CTF والمقالات والأبحاث وأدوات التقييم الذاتي المجانية، بالعربية والإنجليزية.",
          "المختبرات المميزة (عند إتاحتها): اشتراك شخصي لمتعلّم واحد، يُدفع شهريًا أو سنويًا، ويضيف مختبرات وحزم تدريب مميزة إلى الحساب المجاني. وما يتضمنه موصوف في صفحته وقت الشراء.",
          "خدمات مهنية: جلسات ومراجعات وورش عمل وتجارب بسعر ثابت تقدّمها د. عبير الشمري، كما هو موصوف في صفحة كل خدمة أو في عرض سعر مكتوب.",
        ],
      },
    },
    {
      heading: { en: "2. Your account", ar: "2. حسابك" },
      body: {
        en: [
          "Some features need a free account. Give accurate details, keep your password private and tell us at once if you think someone else used your account.",
          "A Labs Premium subscription is for one person. Do not share your login. Teams can ask about Labs Team.",
        ],
        ar: [
          "تتطلب بعض الميزات حسابًا مجانيًا. قدّم بيانات صحيحة، واحفظ كلمة مرورك سرًّا، وأخبرنا فورًا إذا ظننت أن شخصًا آخر استخدم حسابك.",
          "اشتراك المختبرات المميزة لشخص واحد، فلا تشارك بيانات الدخول. ويمكن للفرق الاستفسار عن مختبرات الفريق.",
        ],
      },
    },
    {
      heading: { en: "3. Prices, payment and subscriptions", ar: "3. الأسعار والدفع والاشتراكات" },
      body: {
        en: [
          "Prices are in US dollars and shown before you pay. Any Kuwaiti dinar amounts are for reference only.",
          "Online payments are processed by our payment partners. Where a checkout says so, our online reseller Paddle.com is the Merchant of Record for the order and handles payment, invoicing and sales tax. Other payments are processed by PayPal or by invoice.",
          "Subscriptions renew automatically at the end of each billing period until you cancel. You can cancel at any time; you keep access until the end of the period you have paid for. We will tell you in advance about any price change, and it applies from your next renewal.",
          "We never see or store your full card details.",
        ],
        ar: [
          "الأسعار بالدولار الأمريكي وتظهر قبل الدفع، وأي مبالغ بالدينار الكويتي للاستئناس فقط.",
          "تُعالَج المدفوعات الإلكترونية عبر شركاء الدفع لدينا. وحيث تذكر صفحة الدفع ذلك، يكون الموزّع الإلكتروني Paddle.com هو البائع المسجَّل (Merchant of Record) للطلب، ويتولى الدفع والفوترة وضريبة المبيعات. وتُعالَج المدفوعات الأخرى عبر PayPal أو بفاتورة.",
          "تتجدد الاشتراكات تلقائيًا في نهاية كل فترة فوترة حتى تلغيها. يمكنك الإلغاء في أي وقت، ويبقى وصولك حتى نهاية الفترة المدفوعة. وسنخبرك مسبقًا بأي تغيير في السعر، ويُطبَّق من التجديد التالي.",
          "لا نرى بيانات بطاقتك كاملة ولا نحتفظ بها.",
        ],
      },
    },
    {
      heading: { en: "4. Refunds", ar: "4. الاسترداد" },
      body: {
        en: ["Refunds follow our Refund Policy, which is part of these terms."],
        ar: ["يخضع الاسترداد لسياسة الاسترداد لدينا، وهي جزء من هذه الشروط."],
      },
    },
    {
      heading: { en: "5. Fair use of labs and content", ar: "5. الاستخدام العادل للمختبرات والمحتوى" },
      body: {
        en: [
          "All labs, scenarios, articles, images, characters and code on the site belong to CyberAbeer or its licensors. You may use them for your own learning and share links to them.",
          "Do not copy, resell or republish our content, scrape the site, cheat the scoring, or attack, probe or overload the site or other users. Security labs are simulations: never use what you learn against systems you are not authorised to test.",
          "We may suspend an account that breaks these rules.",
        ],
        ar: [
          "جميع المختبرات والسيناريوهات والمقالات والصور والشخصيات والبرمجيات في الموقع مملوكة لـ CyberAbeer أو للجهات المرخِّصة لها. يمكنك استخدامها لتعلّمك الشخصي ومشاركة روابطها.",
          "لا يجوز نسخ محتوانا أو إعادة بيعه أو نشره، ولا استخراج بيانات الموقع آليًا، ولا التلاعب بالنتائج، ولا مهاجمة الموقع أو المستخدمين أو فحصهم أو إغراقهم بالطلبات. المختبرات الأمنية محاكاة: لا تستخدم ما تتعلمه أبدًا ضد أنظمة غير مصرّح لك باختبارها.",
          "يجوز لنا إيقاف أي حساب يخالف هذه القواعد.",
        ],
      },
    },
    {
      heading: { en: "6. Certificates and badges", ar: "6. الشهادات والأوسمة" },
      body: {
        en: [
          "Badges and certificates show that you completed a CyberAbeer lab or challenge. They are not professional certifications. CyberAbeer is not affiliated with or endorsed by ISC2, ISACA or any other certification body; \"CISSP-style\" means our own original questions at a similar level.",
        ],
        ar: [
          "تُثبت الأوسمة والشهادات أنك أكملت مختبرًا أو تحديًا من CyberAbeer، وليست شهادات مهنية. CyberAbeer غير تابعة لـ ISC2 أو ISACA أو أي جهة اعتماد أخرى ولا تحظى بتأييدها، وعبارة «بأسلوب CISSP» تعني أسئلتنا الأصلية بمستوى مشابه.",
        ],
      },
    },
    {
      heading: { en: "7. Information, not professional advice", ar: "7. معلومات وليست استشارة مهنية" },
      body: {
        en: [
          "Free content and tool results are general education. They are not legal, audit or security advice for your organisation. Professional services are delivered with reasonable skill and care as described in the offer.",
        ],
        ar: [
          "المحتوى المجاني ونتائج الأدوات تعليم عام، وليست استشارة قانونية أو تدقيقية أو أمنية لمؤسستك. وتُقدَّم الخدمات المهنية بالمهارة والعناية المعقولة كما هو موصوف في العرض.",
        ],
      },
    },
    {
      heading: { en: "8. Liability", ar: "8. المسؤولية" },
      body: {
        en: [
          "We work to keep the site available and accurate, but it is provided as is. To the extent the law allows, our total liability for any claim is limited to the amount you paid us in the 12 months before the claim. Nothing in these terms limits rights you have as a consumer that cannot be limited by law.",
        ],
        ar: [
          "نعمل على إبقاء الموقع متاحًا ودقيقًا، لكنه يُقدَّم كما هو. وفي الحدود التي يسمح بها القانون، تقتصر مسؤوليتنا الإجمالية عن أي مطالبة على المبلغ الذي دفعته لنا خلال الأشهر الاثني عشر السابقة للمطالبة. ولا يقيّد أي شيء في هذه الشروط حقوقك كمستهلك التي لا يجوز تقييدها قانونًا.",
        ],
      },
    },
    {
      heading: { en: "9. Changes and governing law", ar: "9. التعديلات والقانون الحاكم" },
      body: {
        en: [
          "We may update these terms; the date at the top shows the latest version, and important changes will be announced on the site or by email. These terms are governed by the laws of the State of Kuwait, without affecting mandatory consumer protections where you live.",
        ],
        ar: [
          "قد نحدّث هذه الشروط، ويبيّن التاريخ في الأعلى أحدث نسخة، وسنعلن التغييرات المهمة في الموقع أو بالبريد الإلكتروني. تخضع هذه الشروط لقوانين دولة الكويت، دون المساس بحماية المستهلك الإلزامية في مكان إقامتك.",
        ],
      },
    },
    {
      heading: { en: "10. Contact", ar: "10. التواصل" },
      body: {
        en: [`Questions about these terms: ${LEGAL.email}.`],
        ar: [`للاستفسار عن هذه الشروط: ${LEGAL.email}.`],
      },
    },
  ],
};

export const PRIVACY: LegalDoc = {
  slug: "privacy",
  title: { en: "Privacy Policy", ar: "سياسة الخصوصية" },
  intro: {
    en: `This policy explains what personal data ${LEGAL.website} collects, why, and your choices. The controller is Dr. ${N.en}, trading as CyberAbeer, ${LEGAL.country.en}. Contact: ${LEGAL.email}.`,
    ar: `توضّح هذه السياسة البيانات الشخصية التي يجمعها موقع ${LEGAL.website} وسبب جمعها وخياراتك. والمسؤولة عن البيانات هي د. ${N.ar}، باسمها التجاري CyberAbeer، ${LEGAL.country.ar}. للتواصل: ${LEGAL.email}.`,
  },
  sections: [
    {
      heading: { en: "1. What we collect", ar: "1. ما الذي نجمعه" },
      body: {
        en: [
          "• Account: your email address, name if you give it, and a securely hashed password (handled by our authentication provider).",
          "• Learning progress: lab and challenge results, scores, XP, badges and certificates linked to your account.",
          "• Forms: what you send through contact, enquiry and booking forms (for example name, email, organisation and message), and answers you give in free self-check tools.",
          "• Newsletter: your email address and subscription status, if you subscribe.",
          "• Payments: our payment partners (Paddle, PayPal) collect your payment details. We receive only what we need to provide the service: your name, email, what you bought, the amount, the transaction or subscription reference and its status. We never receive your full card number.",
          "• Site statistics: the page address, language and referring website of each page view, with no IP address, cookie or device identifier stored; plus privacy-friendly, cookie-free statistics from our hosting provider.",
          "• Security: your IP address is used briefly to limit abuse (for example too many form submissions) and appears in short-lived server logs.",
        ],
        ar: [
          "• الحساب: بريدك الإلكتروني، واسمك إن قدّمته، وكلمة مرور مشفّرة بأمان (يتولاها مزوّد خدمة الدخول).",
          "• تقدّم التعلّم: نتائج المختبرات والتحديات والدرجات ونقاط الخبرة والأوسمة والشهادات المرتبطة بحسابك.",
          "• النماذج: ما ترسله عبر نماذج التواصل والاستفسار والحجز (مثل الاسم والبريد والجهة والرسالة)، وإجاباتك في أدوات التقييم الذاتي المجانية.",
          "• النشرة البريدية: بريدك الإلكتروني وحالة اشتراكك إن اشتركت.",
          "• المدفوعات: يجمع شركاء الدفع (Paddle وPayPal) بيانات الدفع. ولا نتلقى إلا ما نحتاجه لتقديم الخدمة: اسمك وبريدك وما اشتريته والمبلغ ومرجع العملية أو الاشتراك وحالته. ولا نتلقى رقم بطاقتك كاملًا أبدًا.",
          "• إحصاءات الموقع: عنوان الصفحة ولغتها والموقع الذي أحالك إليها لكل زيارة، دون تخزين عنوان IP أو ملفات تعريف الارتباط أو معرّف الجهاز، إضافة إلى إحصاءات تحترم الخصوصية بلا ملفات تعريف ارتباط من مزوّد الاستضافة.",
          "• الأمان: يُستخدم عنوان IP لفترة قصيرة للحد من إساءة الاستخدام (مثل كثرة إرسال النماذج)، ويظهر في سجلات خادم قصيرة الأمد.",
        ],
      },
    },
    {
      heading: { en: "2. Why we use it", ar: "2. لماذا نستخدمها" },
      body: {
        en: [
          "To run your account and save your progress; to answer your messages and deliver services you book; to process subscriptions and payments and give access to what you paid for; to send newsletters you asked for (unsubscribe at any time from any email); to keep the site secure; and to understand which pages help people, in aggregate.",
          "We do not sell your personal data and we do not use it for third-party advertising.",
        ],
        ar: [
          "لتشغيل حسابك وحفظ تقدّمك، والرد على رسائلك وتقديم الخدمات التي تحجزها، ومعالجة الاشتراكات والمدفوعات ومنحك الوصول لما دفعت مقابله، وإرسال النشرات التي طلبتها (ويمكنك إلغاء الاشتراك في أي وقت من أي رسالة)، والحفاظ على أمان الموقع، وفهم الصفحات المفيدة بصورة إجمالية.",
          "لا نبيع بياناتك الشخصية ولا نستخدمها لإعلانات جهات أخرى.",
        ],
      },
    },
    {
      heading: { en: "3. Cookies and browser storage", ar: "3. ملفات تعريف الارتباط والتخزين في المتصفح" },
      body: {
        en: [
          "We use one essential cookie to keep you logged in. Your browser's local storage keeps small preferences (light or dark mode, sound on or off) and in-progress lab state. We use no advertising or tracking cookies. Payment pages of our partners may set their own cookies under their policies.",
        ],
        ar: [
          "نستخدم ملف تعريف ارتباط أساسيًا واحدًا لإبقائك مسجّل الدخول. ويحفظ التخزين المحلي في متصفحك تفضيلات صغيرة (الوضع الفاتح أو الداكن، وتشغيل الصوت أو إيقافه) وحالة المختبر الجارية. لا نستخدم ملفات تعريف ارتباط إعلانية أو للتتبّع. وقد تضع صفحات الدفع لدى شركائنا ملفاتها الخاصة وفق سياساتها.",
        ],
      },
    },
    {
      heading: { en: "4. Who processes it for us", ar: "4. من يعالجها نيابةً عنا" },
      body: {
        en: [
          "• Supabase: database and login.",
          "• Vercel: website hosting and cookie-free statistics.",
          "• Resend: sending emails.",
          "• Upstash: abuse rate limiting.",
          "• Paddle (Merchant of Record) and PayPal: payments, invoices and tax.",
          "They process data only to provide their service to us. Some are located outside Kuwait, including in the United States.",
        ],
        ar: [
          "• Supabase: قاعدة البيانات وتسجيل الدخول.",
          "• Vercel: استضافة الموقع والإحصاءات بلا ملفات تعريف ارتباط.",
          "• Resend: إرسال الرسائل البريدية.",
          "• Upstash: الحد من إساءة الاستخدام.",
          "• Paddle (البائع المسجَّل) وPayPal: المدفوعات والفواتير والضرائب.",
          "يعالجون البيانات فقط لتقديم خدماتهم لنا، ويقع بعضهم خارج الكويت، بما في ذلك الولايات المتحدة.",
        ],
      },
    },
    {
      heading: { en: "5. How long we keep it", ar: "5. مدة الاحتفاظ بها" },
      body: {
        en: [
          "Account and progress data: while your account exists. Messages and enquiries: as long as needed to handle them and for our records. Payment records: as long as tax and accounting rules require. Newsletter data: until you unsubscribe. Server logs: a short period.",
        ],
        ar: [
          "بيانات الحساب والتقدّم: ما دام حسابك قائمًا. الرسائل والاستفسارات: طوال المدة اللازمة لمعالجتها ولسجلاتنا. سجلات الدفع: المدة التي تتطلبها قواعد الضرائب والمحاسبة. بيانات النشرة: حتى تلغي الاشتراك. سجلات الخادم: مدة قصيرة.",
        ],
      },
    },
    {
      heading: { en: "6. Your choices and rights", ar: "6. خياراتك وحقوقك" },
      body: {
        en: [
          `You can ask for a copy of your data, ask us to correct or delete it, or object to a use, by emailing ${LEGAL.email}. We answer within 30 days. Deleting your account removes your progress, badges and certificates; payment records we must keep by law are kept.`,
        ],
        ar: [
          `يمكنك طلب نسخة من بياناتك أو تصحيحها أو حذفها أو الاعتراض على استخدام معيّن، بمراسلتنا على ${LEGAL.email}. نرد خلال 30 يومًا. وحذف حسابك يزيل تقدّمك وأوسمتك وشهاداتك، مع الاحتفاظ بسجلات الدفع التي يلزمنا القانون بحفظها.`,
        ],
      },
    },
    {
      heading: { en: "7. Security and children", ar: "7. الأمان والأطفال" },
      body: {
        en: [
          "We protect data with encryption in transit, access controls and row-level database security, and we limit who can see it. The site is not directed at children under 13, and we do not knowingly collect their data.",
        ],
        ar: [
          "نحمي البيانات بالتشفير أثناء النقل وضوابط الوصول وأمان قاعدة البيانات على مستوى الصفوف، ونحصر من يمكنه الاطلاع عليها. الموقع غير موجّه للأطفال دون 13 عامًا، ولا نجمع بياناتهم عن علم.",
        ],
      },
    },
    {
      heading: { en: "8. Changes", ar: "8. التعديلات" },
      body: {
        en: ["We will update this page when our practices change; the date at the top shows the latest version."],
        ar: ["سنحدّث هذه الصفحة عند تغيّر ممارساتنا، ويبيّن التاريخ في الأعلى أحدث نسخة."],
      },
    },
  ],
};

export const REFUNDS: LegalDoc = {
  slug: "refund-policy",
  title: { en: "Refund Policy", ar: "سياسة الاسترداد" },
  intro: {
    en: "We want you to be happy with what you buy. If you are not, ask for your money back.",
    ar: "نريد أن تكون راضيًا عمّا تشتريه، وإن لم تكن كذلك فاطلب استرداد مبلغك.",
  },
  sections: [
    {
      heading: { en: "Labs Premium and other digital purchases", ar: "المختبرات المميزة والمشتريات الرقمية الأخرى" },
      body: {
        en: [
          "You can ask for a full refund within 14 days of any payment, including a renewal. No questions asked.",
          "You can cancel a subscription at any time so it does not renew; you keep access until the end of the period you paid for.",
        ],
        ar: [
          "يمكنك طلب استرداد كامل المبلغ خلال 14 يومًا من أي دفعة، بما في ذلك التجديد، دون أي أسئلة.",
          "يمكنك إلغاء الاشتراك في أي وقت حتى لا يتجدد، ويبقى وصولك حتى نهاية الفترة المدفوعة.",
        ],
      },
    },
    {
      heading: { en: "Sessions, reviews, workshops and pilots", ar: "الجلسات والمراجعات وورش العمل والتجارب" },
      body: {
        en: [
          "Full refund on request before the work starts. If we cannot deliver within the timing stated on the offer, you choose a new date or a full refund.",
        ],
        ar: [
          "استرداد كامل عند الطلب قبل بدء العمل. وإذا تعذّر علينا التنفيذ ضمن المدة المذكورة في العرض، تختار موعدًا جديدًا أو استرداد المبلغ كاملًا.",
        ],
      },
    },
    {
      heading: { en: "How to ask", ar: "طريقة الطلب" },
      body: {
        en: [
          `Email ${LEGAL.email} with the email you paid with and your receipt or order reference. If your order was processed by Paddle, you can also request the refund through the link in your Paddle receipt. Refunds go back to the original payment method, usually within 5 to 10 business days depending on your bank or card.`,
        ],
        ar: [
          `راسلنا على ${LEGAL.email} بالبريد الذي دفعت به مع الإيصال أو مرجع الطلب. وإذا عالج Paddle طلبك، يمكنك أيضًا طلب الاسترداد من الرابط في إيصال Paddle. يُعاد المبلغ إلى وسيلة الدفع الأصلية، عادةً خلال 5 إلى 10 أيام عمل بحسب البنك أو البطاقة.`,
        ],
      },
    },
  ],
};

export const LEGAL_DOCS = { terms: TERMS, privacy: PRIVACY, "refund-policy": REFUNDS } as const;
