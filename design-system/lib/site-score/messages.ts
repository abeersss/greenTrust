/**
 * Plain-language text for every SiteScore finding, in English and
 * Arabic. {name} placeholders are filled from the finding's params.
 * "fix" is shown only when the finding didn't pass.
 */
type T = { en: string; ar: string };
type Msg = { title: T; fix?: T };

export const CATEGORY_TITLES: Record<string, T> = {
  email: { en: "Email protection", ar: "حماية البريد الإلكتروني" },
  padlock: { en: "The padlock", ar: "القفل الأمني" },
  browser: { en: "Browser security settings", ar: "إعدادات الأمان في المتصفح" },
  domain: { en: "Domain basics", ar: "أساسيات النطاق" },
};

export const ERRORS: Record<string, T> = {
  empty: { en: "Please type a website, for example example.com.", ar: "يرجى كتابة موقع، مثل example.com." },
  too_long: { en: "That name is too long to be a website.", ar: "هذا الاسم أطول من أن يكون موقعًا." },
  not_a_domain: {
    en: "Please type only the website name, for example example.com, without pages, ports or anything else.",
    ar: "يرجى كتابة اسم الموقع فقط، مثل example.com، دون صفحات أو منافذ أو أي إضافات.",
  },
  ip_not_allowed: { en: "Please type a website name, not a number address.", ar: "يرجى كتابة اسم موقع، وليس عنوانًا رقميًا." },
  internal_name: {
    en: "That looks like a private or test name. SiteScore only checks public websites.",
    ar: "يبدو هذا اسمًا داخليًا أو تجريبيًا. يفحص سايت سكور المواقع العامة فقط.",
  },
  blocked: {
    en: "This website points to a private network address, so SiteScore won't check it.",
    ar: "يشير هذا الموقع إلى عنوان شبكة خاصة، لذلك لن يفحصه سايت سكور.",
  },
  rate_limited: {
    en: "Too many checks in a short time. Please wait a minute and try again.",
    ar: "عدد كبير من الفحوصات في وقت قصير. يرجى الانتظار دقيقة والمحاولة مجددًا.",
  },
  timeout: { en: "The website took too long to answer. Please try again later.", ar: "استغرق الموقع وقتًا طويلًا للرد. يرجى المحاولة لاحقًا." },
  unreachable: {
    en: "We couldn't reach that website. Check the spelling and try again.",
    ar: "تعذّر الوصول إلى هذا الموقع. تحقّق من الكتابة وحاول مجددًا.",
  },
  not_found: {
    en: "That website doesn't exist. Check the spelling and try again.",
    ar: "هذا الموقع غير موجود. تحقّق من الكتابة وحاول مجددًا.",
  },
  forbidden: { en: "Please use the form on this page.", ar: "يرجى استخدام النموذج في هذه الصفحة." },
  invalid: { en: "Something went wrong. Please try again.", ar: "حدث خطأ ما. يرجى المحاولة مجددًا." },
  network: { en: "Connection problem. Please try again.", ar: "مشكلة في الاتصال. يرجى المحاولة مجددًا." },
};

export const FINDINGS: Record<string, Msg> = {
  spf_strict: { title: { en: "SPF record is strict: only approved servers can send email for this domain.", ar: "سجل SPF صارم: يمكن للخوادم المعتمدة فقط إرسال البريد باسم هذا النطاق." } },
  spf_soft: {
    title: { en: "SPF record exists but only marks unapproved senders as suspicious (~all).", ar: "سجل SPF موجود لكنه يكتفي بوسم المرسلين غير المعتمدين كمشبوهين (~all)." },
    fix: { en: "Once all your senders are listed, change ~all to -all.", ar: "بعد إدراج جميع جهات الإرسال، غيّر ~all إلى ‎-all." },
  },
  spf_weak: {
    title: { en: "SPF record lets anyone send email in this domain's name.", ar: "سجل SPF يسمح لأي شخص بإرسال بريد باسم هذا النطاق." },
    fix: { en: "End the SPF record with -all (or ~all while testing).", ar: "اجعل سجل SPF ينتهي بـ ‎-all (أو ~all أثناء الاختبار)." },
  },
  spf_missing: {
    title: { en: "No SPF record: scammers can more easily send email pretending to be this company.", ar: "لا يوجد سجل SPF: يسهل على المحتالين إرسال بريد ينتحل اسم هذه الشركة." },
    fix: { en: "Publish an SPF TXT record listing your email providers, ending in -all. If you never send email, publish \"v=spf1 -all\".", ar: "انشر سجل SPF من نوع TXT يذكر مزوّدي البريد لديك وينتهي بـ ‎-all. وإن كنت لا ترسل بريدًا أبدًا فانشر \"v=spf1 -all\"." },
  },
  spf_multiple: {
    title: { en: "More than one SPF record: email servers treat this as an error and may ignore them.", ar: "يوجد أكثر من سجل SPF: تعامل خوادم البريد ذلك كخطأ وقد تتجاهلها." },
    fix: { en: "Merge them into a single SPF record.", ar: "ادمجها في سجل SPF واحد." },
  },
  dmarc_enforced: { title: { en: "DMARC is enforced (policy: {policy}): fake email in this name is blocked or sent to spam.", ar: "سياسة DMARC مُفعّلة ({policy}): يُحظر البريد المزيّف بهذا الاسم أو يُحوَّل إلى البريد المزعج." } },
  dmarc_partial: {
    title: { en: "DMARC policy is {policy}, but only for {pct}% of email.", ar: "سياسة DMARC هي {policy}، لكن على {pct}% فقط من الرسائل." },
    fix: { en: "Raise pct to 100 once reports look clean.", ar: "ارفع قيمة pct إلى 100 بعد التأكد من سلامة التقارير." },
  },
  dmarc_monitor: {
    title: { en: "DMARC is only monitoring (p=none): fake email in this name still gets delivered.", ar: "سياسة DMARC للمراقبة فقط (p=none): ما زال البريد المزيّف بهذا الاسم يُسلَّم." },
    fix: { en: "Move to p=quarantine, then p=reject, after reviewing the reports.", ar: "انتقل إلى p=quarantine ثم p=reject بعد مراجعة التقارير." },
  },
  dmarc_missing: {
    title: { en: "No DMARC record: nothing tells email providers to reject fakes using this name.", ar: "لا يوجد سجل DMARC: لا شيء يطلب من مزوّدي البريد رفض الرسائل المزيّفة بهذا الاسم." },
    fix: { en: "Publish a DMARC record at _dmarc, start with p=none to collect reports, then move to p=reject.", ar: "انشر سجل DMARC على _dmarc، وابدأ بـ p=none لجمع التقارير ثم انتقل إلى p=reject." },
  },
  dkim_found: { title: { en: "DKIM signing key found (selector \"{selector}\"): emails can be cryptographically signed.", ar: "تم العثور على مفتاح توقيع DKIM (المحدِّد \"{selector}\"): يمكن توقيع الرسائل رقميًا." } },
  dkim_unknown: { title: { en: "DKIM: no key at the common names we check. It may still exist under a private name, so this doesn't affect the score.", ar: "DKIM: لم نجد مفتاحًا في الأسماء الشائعة التي نفحصها. قد يكون موجودًا باسم خاص، لذلك لا يؤثر على التقييم." } },
  email_lookup_failed: {
    title: {
      en: "We couldn't read this domain's email records just now, so email protection isn't scored. Try again later.",
      ar: "تعذّرت قراءة سجلات البريد لهذا النطاق الآن، لذلك لم تدخل حماية البريد في التقييم. حاول لاحقًا.",
    },
  },
  no_mx: { title: { en: "This domain doesn't receive email (no MX record).", ar: "هذا النطاق لا يستقبل بريدًا (لا يوجد سجل MX)." } },

  no_https: {
    title: { en: "The website doesn't work over a secure (https) connection.", ar: "لا يعمل الموقع عبر اتصال آمن (https)." },
    fix: { en: "Install a free certificate (for example from Let's Encrypt) and serve the site over https.", ar: "ثبّت شهادة مجانية (مثل Let's Encrypt) وقدّم الموقع عبر https." },
  },
  cert_valid: { title: { en: "Certificate is valid and trusted by browsers (issued by {issuer}).", ar: "الشهادة صالحة وموثوقة لدى المتصفحات (صادرة عن {issuer})." } },
  cert_invalid: {
    title: { en: "Browsers will show a security warning: the certificate isn't trusted ({reason}).", ar: "ستعرض المتصفحات تحذيرًا أمنيًا: الشهادة غير موثوقة ({reason})." },
    fix: { en: "Replace it with a certificate from a trusted authority that matches the website name.", ar: "استبدلها بشهادة من جهة موثوقة تطابق اسم الموقع." },
  },
  cert_expired: {
    title: { en: "The certificate has expired.", ar: "انتهت صلاحية الشهادة." },
    fix: { en: "Renew it now and turn on automatic renewal.", ar: "جدّدها فورًا وفعّل التجديد التلقائي." },
  },
  cert_expiring: {
    title: { en: "The certificate expires in {days} days.", ar: "تنتهي صلاحية الشهادة خلال {days} يومًا." },
    fix: { en: "Renew it soon and turn on automatic renewal.", ar: "جدّدها قريبًا وفعّل التجديد التلقائي." },
  },
  cert_fresh: { title: { en: "Certificate is current ({days} days left).", ar: "الشهادة سارية (متبقٍ {days} يومًا)." } },
  tls_modern: { title: { en: "Uses a modern encryption version ({protocol}).", ar: "يستخدم إصدار تشفير حديثًا ({protocol})." } },
  tls_old: {
    title: { en: "Uses an outdated encryption version ({protocol}).", ar: "يستخدم إصدار تشفير قديمًا ({protocol})." },
    fix: { en: "Allow only TLS 1.2 and TLS 1.3 on the web server.", ar: "اسمح فقط بـ TLS 1.2 وTLS 1.3 على خادم الويب." },
  },

  http_redirects: { title: { en: "Visitors who type http:// are sent to the secure version.", ar: "يُحوَّل الزوار الذين يكتبون http://‎ إلى النسخة الآمنة." } },
  http_closed: { title: { en: "The insecure (http) version isn't offered at all.", ar: "النسخة غير الآمنة (http) غير متاحة أصلًا." } },
  http_no_redirect: {
    title: { en: "The insecure http:// version doesn't redirect to https.", ar: "النسخة غير الآمنة http://‎ لا تحوّل إلى https." },
    fix: { en: "Redirect all http traffic to https with a permanent (301) redirect.", ar: "حوّل كل حركة http إلى https بتحويل دائم (301)." },
  },
  hsts_ok: { title: { en: "HSTS is on: browsers will always use the secure connection.", ar: "HSTS مُفعّل: ستستخدم المتصفحات الاتصال الآمن دائمًا." } },
  hsts_short: {
    title: { en: "HSTS is on but for a short time.", ar: "HSTS مُفعّل لكن لمدة قصيرة." },
    fix: { en: "Set max-age to at least 15552000 (6 months).", ar: "اضبط max-age على 15552000 على الأقل (6 أشهر)." },
  },
  hsts_missing: {
    title: { en: "No HSTS: a visitor's first connection could be downgraded to insecure.", ar: "لا يوجد HSTS: قد يُخفَّض أول اتصال للزائر إلى اتصال غير آمن." },
    fix: { en: "Send the header Strict-Transport-Security: max-age=31536000; includeSubDomains.", ar: "أرسل الترويسة Strict-Transport-Security: max-age=31536000; includeSubDomains." },
  },
  csp_ok: { title: { en: "Content Security Policy is set, which limits harmful scripts.", ar: "سياسة أمان المحتوى (CSP) مضبوطة، مما يحدّ من البرامج الضارة." } },
  csp_missing: {
    title: { en: "No Content Security Policy: injected scripts are harder to block.", ar: "لا توجد سياسة أمان محتوى (CSP): يصعب حظر البرامج المحقونة." },
    fix: { en: "Add a Content-Security-Policy header that allows only your own scripts and trusted sources.", ar: "أضف ترويسة Content-Security-Policy تسمح فقط ببرامجك ومصادر موثوقة." },
  },
  xcto_ok: { title: { en: "Browsers are told not to guess file types (nosniff).", ar: "يُطلب من المتصفحات عدم تخمين أنواع الملفات (nosniff)." } },
  xcto_missing: {
    title: { en: "Browsers may guess file types, which can be abused.", ar: "قد تخمّن المتصفحات أنواع الملفات، وهو ما قد يُستغل." },
    fix: { en: "Send X-Content-Type-Options: nosniff.", ar: "أرسل X-Content-Type-Options: nosniff." },
  },
  frame_ok: { title: { en: "Other sites can't secretly embed this site (clickjacking protection).", ar: "لا يمكن للمواقع الأخرى تضمين هذا الموقع خفية (حماية من الاختطاف بالنقر)." } },
  frame_missing: {
    title: { en: "Other sites could embed this site in a hidden frame to trick users (clickjacking).", ar: "يمكن لمواقع أخرى تضمين هذا الموقع في إطار مخفي لخداع المستخدمين (الاختطاف بالنقر)." },
    fix: { en: "Send X-Frame-Options: DENY or a CSP frame-ancestors rule.", ar: "أرسل X-Frame-Options: DENY أو قاعدة frame-ancestors في CSP." },
  },
  referrer_ok: { title: { en: "Referrer policy is set, limiting what leaks to other sites.", ar: "سياسة المُحيل مضبوطة، مما يحدّ مما يتسرّب إلى المواقع الأخرى." } },
  referrer_missing: {
    title: { en: "No referrer policy: full page addresses may leak to other sites.", ar: "لا توجد سياسة مُحيل: قد تتسرّب عناوين الصفحات كاملة إلى مواقع أخرى." },
    fix: { en: "Send Referrer-Policy: strict-origin-when-cross-origin.", ar: "أرسل Referrer-Policy: strict-origin-when-cross-origin." },
  },
  permissions_ok: { title: { en: "Permissions policy limits access to camera, microphone and similar features.", ar: "سياسة الأذونات تحدّ من الوصول إلى الكاميرا والميكروفون وما شابه." } },
  permissions_missing: {
    title: { en: "No permissions policy for features like camera and microphone.", ar: "لا توجد سياسة أذونات لميزات مثل الكاميرا والميكروفون." },
    fix: { en: "Send a Permissions-Policy header that turns off features you don't use.", ar: "أرسل ترويسة Permissions-Policy تعطّل الميزات التي لا تستخدمها." },
  },

  expiry_ok: { title: { en: "Domain registration is current ({days} days left).", ar: "تسجيل النطاق ساري (متبقٍ {days} يومًا)." } },
  expiry_near: {
    title: { en: "Domain registration expires in {days} days.", ar: "ينتهي تسجيل النطاق خلال {days} يومًا." },
    fix: { en: "Renew it and turn on auto-renew with your registrar.", ar: "جدّده وفعّل التجديد التلقائي لدى المسجّل." },
  },
  expiry_soon: {
    title: { en: "Domain registration expires in {days} days: if it lapses, someone else could take it.", ar: "ينتهي تسجيل النطاق خلال {days} يومًا: إن انتهى قد يستولي عليه غيرك." },
    fix: { en: "Renew now and turn on auto-renew.", ar: "جدّده الآن وفعّل التجديد التلقائي." },
  },
  expiry_unknown: { title: { en: "The registry doesn't publish an expiry date for this domain, so it isn't scored.", ar: "لا ينشر السجل تاريخ انتهاء لهذا النطاق، لذلك لا يدخل في التقييم." } },
  dnssec_on: { title: { en: "DNSSEC is on: the domain's records are signed against tampering.", ar: "DNSSEC مُفعّل: سجلات النطاق موقّعة ضد التلاعب." } },
  dnssec_off: {
    title: { en: "DNSSEC is off.", ar: "DNSSEC غير مُفعّل." },
    fix: { en: "Turn on DNSSEC with your DNS provider and registrar.", ar: "فعّل DNSSEC لدى مزوّد DNS والمسجّل." },
  },
  caa_ok: { title: { en: "CAA record limits which authorities may issue certificates.", ar: "سجل CAA يحدّد الجهات المسموح لها بإصدار الشهادات." } },
  caa_missing: {
    title: { en: "No CAA record: any certificate authority may issue certificates for this domain.", ar: "لا يوجد سجل CAA: يمكن لأي جهة إصدار شهادات لهذا النطاق." },
    fix: { en: "Add a CAA record naming the certificate authority you use.", ar: "أضف سجل CAA يحدّد جهة إصدار الشهادات التي تستخدمها." },
  },
};

export function fill(text: string, params?: Record<string, string | number>): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (_, k: string) => (params[k] !== undefined ? String(params[k]) : ""));
}
