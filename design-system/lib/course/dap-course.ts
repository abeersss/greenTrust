// Generated from the course source (gen/site_data.py). Edit the source, not this file.
export type Bi = { en: string; ar: string };
export interface CourseLab { title: Bi; href: string; exercise: string; isNew: boolean; desc: Bi }
export interface CourseDay { n: number; title: Bi; subject: Bi; medal: Bi; topics: Bi[]; objectives: Bi[]; exercises: { id: string; title: Bi }[]; labs: CourseLab[]; files: { workbook: Bi; exercises: Bi } }
export const COURSE_PATH = "/labs/digital-asset-protection";
export const COURSE_TITLE: Bi = {
 "en": "Cybersecurity and Digital Asset Protection",
 "ar": "الأمن السيبراني وحماية الأصول الرقمية"
};
export const COURSE_SERIES: Bi = {
 "en": "CyberAbeer Professional Training",
 "ar": "سلسلة CyberAbeer للتدريب المهني"
};
export const COURSE_AIM: Bi = {
 "en": "Build an integrated defensive security environment that ensures business continuity and protects sensitive information against cyberattacks and evolving digital threats.",
 "ar": "بناء منظومة دفاعية متكاملة تضمن استمرارية الأعمال وحماية البيانات الحساسة من الاختراقات والتهديدات الرقمية المتطورة."
};
export const COURSE_SAFETY: Bi = {
 "en": "All labs are defensive and use invented data. Never scan, capture or test any system without written authorisation from its owner.",
 "ar": "كل المختبرات دفاعية وتستخدم بيانات مختلقة. لا تفحص أي نظام ولا تلتقط حركته ولا تختبره دون إذن مكتوب من مالكه."
};
export const COURSE_DISCLAIMER: Bi = {
 "en": "CISSP is a certification of ISC2 and CISM is a certification of ISACA. This course uses their public domain names as learning references only. It is not an official or endorsed certification course.",
 "ar": "‏CISSP شهادة تابعة لمنظمة ISC2، وCISM شهادة تابعة لمنظمة ISACA. تستخدم هذه الدورة أسماء مجالاتهما المعلنة كمراجع تعليمية فقط، وهي ليست دورة رسمية أو معتمدة منهما."
};
export const PCAP_FILE = "LongLing_Traffic_Lab.pcap";
export const COURSE_REFS: { title: string; href: string }[] = [
 {
  "title": "NIST Cybersecurity Framework (CSF) 2.0, 2024",
  "href": "https://www.nist.gov/cyberframework"
 },
 {
  "title": "NIST SP 800-61 Rev. 3, Incident Response Recommendations, April 2025",
  "href": "https://csrc.nist.gov/pubs/sp/800/61/r3/final"
 },
 {
  "title": "NIST SP 800-30 Rev. 1, Guide for Conducting Risk Assessments",
  "href": "https://csrc.nist.gov/pubs/sp/800/30/r1/final"
 },
 {
  "title": "NIST SP 800-34 Rev. 1, Contingency Planning Guide",
  "href": "https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final"
 },
 {
  "title": "ISO/IEC 27001:2022, Information security management systems",
  "href": "https://www.iso.org/standard/27001"
 },
 {
  "title": "ISO 22301:2019, Business continuity management systems",
  "href": "https://www.iso.org/standard/75106.html"
 },
 {
  "title": "ISC2, CISSP Certification Exam Outline",
  "href": "https://www.isc2.org/certifications/cissp/cissp-exam-outline"
 },
 {
  "title": "ISACA, CISM Exam Content Outline",
  "href": "https://www.isaca.org/credentialing/cism/cism-exam-content-outline"
 },
 {
  "title": "Wireshark User’s Guide",
  "href": "https://www.wireshark.org/docs/wsug_html_chunked/"
 }
];
export const COURSE_DAYS: CourseDay[] = [
 {
  "n": 1,
  "title": {
   "en": "Digital Assets and Security Foundations",
   "ar": "الأصول الرقمية وأسس الأمن السيبراني"
  },
  "subject": {
   "en": "Asset Identification and Management",
   "ar": "إدارة الأصول وتحديدها"
  },
  "medal": {
   "en": "Asset Protection Medal",
   "ar": "ميدالية حماية الأصول"
  },
  "topics": [
   {
    "en": "Security principles: the CIA triad",
    "ar": "مبادئ الأمن: مثلث CIA"
   },
   {
    "en": "What counts as a digital asset",
    "ar": "ما الذي يُعد أصلاً رقمياً"
   },
   {
    "en": "Ownership and the asset lifecycle",
    "ar": "الملكية ودورة حياة الأصل"
   },
   {
    "en": "The asset inventory",
    "ar": "سجل الأصول"
   },
   {
    "en": "Data classification",
    "ar": "تصنيف البيانات"
   },
   {
    "en": "Criticality and protection priorities",
    "ar": "درجة الأهمية وأولويات الحماية"
   }
  ],
  "objectives": [
   {
    "en": "Explain confidentiality, integrity and availability, and match each to a real Long Ling example with no errors.",
    "ar": "يشرح السرية والسلامة والتوافر، ويربط كل مبدأ بمثال من هيئة لونج لينج دون أخطاء."
   },
   {
    "en": "Identify at least 10 of 12 digital assets, including hidden ones, from a written site-walk report.",
    "ar": "يحدد ما لا يقل عن 10 من أصل 12 أصلاً رقمياً، بما فيها الأصول المخفية، من تقرير جولة ميدانية."
   },
   {
    "en": "Complete an asset inventory record with owner, location, data and classification for eight assets.",
    "ar": "يستكمل سجل الأصول لثمانية أصول بالمالك والموقع والبيانات والتصنيف."
   },
   {
    "en": "Classify ten information items using a four-level scheme with at least 80% accuracy and a stated reason.",
    "ar": "يصنف عشرة عناصر معلومات وفق أربعة مستويات بدقة لا تقل عن 80% مع ذكر السبب."
   },
   {
    "en": "Rank assets by criticality and justify where limited protection effort goes first.",
    "ar": "يرتب الأصول حسب درجة أهميتها ويبرر أين يوجَّه جهد الحماية المحدود أولاً."
   }
  ],
  "exercises": [
   {
    "id": "1.1",
    "title": {
     "en": "The Asset Hunt",
     "ar": "البحث عن الأصول"
    }
   },
   {
    "id": "1.2",
    "title": {
     "en": "Build the Digital Asset Inventory",
     "ar": "بناء سجل الأصول الرقمية"
    }
   },
   {
    "id": "1.3",
    "title": {
     "en": "Data Classification Matrix",
     "ar": "مصفوفة تصنيف البيانات"
    }
   },
   {
    "id": "1.4",
    "title": {
     "en": "Lab: Data Guardian",
     "ar": "مختبر: حارس البيانات"
    }
   },
   {
    "id": "1.5",
    "title": {
     "en": "Asset Protection Challenge",
     "ar": "تحدي حماية الأصول"
    }
   }
  ],
  "labs": [
   {
    "title": {
     "en": "Asset Hunt",
     "ar": "صيد الأصول"
    },
    "href": "/labs/digital-asset-protection/asset-hunt",
    "exercise": "1.1",
    "isNew": true,
    "desc": {
     "en": "Find 12 hidden assets in a site-walk report and mark those without an owner.",
     "ar": "العثور على 12 أصلاً في تقرير جولة ميدانية وتحديد ما ليس له مالك."
    }
   },
   {
    "title": {
     "en": "Data Guardian",
     "ar": "حارس البيانات"
    },
    "href": "/challenge/data-guardian",
    "exercise": "1.4",
    "isNew": false,
    "desc": {
     "en": "Audit five data assets with a limited budget and decide which to restrict.",
     "ar": "تدقيق خمسة أصول بيانات بميزانية محدودة وتحديد ما يجب تقييده."
    }
   }
  ],
  "files": {
   "workbook": {
    "en": "CyberAbeer_Day1_Trainee_EN_v1.0.pdf",
    "ar": "CyberAbeer_Day1_Trainee_AR_v1.0.pdf"
   },
   "exercises": {
    "en": "CyberAbeer_Day1_Exercises_EN_v1.0.pdf",
    "ar": "CyberAbeer_Day1_Exercises_AR_v1.0.pdf"
   }
  }
 },
 {
  "n": 2,
  "title": {
   "en": "Cybersecurity Risk Management",
   "ar": "إدارة المخاطر السيبرانية"
  },
  "subject": {
   "en": "Cybersecurity Risk Management",
   "ar": "إدارة المخاطر السيبرانية"
  },
  "medal": {
   "en": "Risk Intelligence Medal",
   "ar": "ميدالية استخبارات المخاطر"
  },
  "topics": [
   {
    "en": "Threat, vulnerability, risk",
    "ar": "التهديد والثغرة والخطر"
   },
   {
    "en": "Vulnerability assessment",
    "ar": "تقييم الثغرات"
   },
   {
    "en": "Likelihood, impact and the risk matrix",
    "ar": "الاحتمال والأثر ومصفوفة المخاطر"
   },
   {
    "en": "Risk treatment and residual risk",
    "ar": "معالجة الخطر والخطر المتبقي"
   },
   {
    "en": "Risk ownership",
    "ar": "ملكية الخطر"
   },
   {
    "en": "Security controls and defence in depth",
    "ar": "الضوابط الأمنية والدفاع المتعدد الطبقات"
   }
  ],
  "objectives": [
   {
    "en": "Distinguish threat, vulnerability and risk in at least 9 of 10 short examples.",
    "ar": "يميز بين التهديد والثغرة والخطر في 9 من 10 أمثلة قصيرة على الأقل."
   },
   {
    "en": "Write five risk statements in the form “cause – event – impact”, each linked to an inventory asset.",
    "ar": "يكتب خمس عبارات خطر بصيغة «سبب – حدث – أثر»، ويربط كلاً منها بأصل في السجل."
   },
   {
    "en": "Score likelihood and impact on a 5×5 matrix and defend the score with evidence.",
    "ar": "يقيّم الاحتمال والأثر على مصفوفة 5×5 ويدافع عن الدرجة بالدليل."
   },
   {
    "en": "Select a treatment, owner and control for each high risk within a fixed budget.",
    "ar": "يختار معالجة ومالكاً وضابطاً لكل خطر عالٍ ضمن ميزانية محددة."
   },
   {
    "en": "Present a risk decision to management in two minutes without technical jargon.",
    "ar": "يعرض قراراً بشأن خطر على الإدارة في دقيقتين دون مصطلحات تقنية."
   }
  ],
  "exercises": [
   {
    "id": "2.1",
    "title": {
     "en": "Threat, vulnerability or risk?",
     "ar": "تهديد أم ثغرة أم خطر؟"
    }
   },
   {
    "id": "2.2",
    "title": {
     "en": "Threat and Vulnerability Assessment",
     "ar": "تقييم التهديدات والثغرات"
    }
   },
   {
    "id": "2.3",
    "title": {
     "en": "Cybersecurity Risk Register",
     "ar": "سجل المخاطر السيبرانية"
    }
   },
   {
    "id": "2.4",
    "title": {
     "en": "Lab: GRCL – Innovation Under Fire",
     "ar": "مختبر: GRCL – الابتكار تحت الضغط"
    }
   },
   {
    "id": "2.5",
    "title": {
     "en": "Board Decision Simulation",
     "ar": "محاكاة قرار مجلس الإدارة"
    }
   }
  ],
  "labs": [
   {
    "title": {
     "en": "Risk Board",
     "ar": "لوحة المخاطر"
    },
    "href": "/labs/digital-asset-protection/risk-board",
    "exercise": "2.3",
    "isNew": true,
    "desc": {
     "en": "Score eight risks and see them appear on a live 5×5 heat map.",
     "ar": "تقييم ثمانية مخاطر ومشاهدتها على خريطة حرارية 5×5 حية."
    }
   },
   {
    "title": {
     "en": "GRCL: Innovation Under Fire",
     "ar": "GRCL: الابتكار تحت الضغط"
    },
    "href": "/challenge/grcl-innovation",
    "exercise": "2.4",
    "isNew": false,
    "desc": {
     "en": "Decide five business requests by weighing governance, risk and compliance evidence.",
     "ar": "اتخاذ قرار في خمسة طلبات عمل بموازنة أدلة الحوكمة والمخاطر والامتثال."
    }
   }
  ],
  "files": {
   "workbook": {
    "en": "CyberAbeer_Day2_Trainee_EN_v1.0.pdf",
    "ar": "CyberAbeer_Day2_Trainee_AR_v1.0.pdf"
   },
   "exercises": {
    "en": "CyberAbeer_Day2_Exercises_EN_v1.0.pdf",
    "ar": "CyberAbeer_Day2_Exercises_AR_v1.0.pdf"
   }
  }
 },
 {
  "n": 3,
  "title": {
   "en": "Network, Data and Access Protection",
   "ar": "حماية الشبكات والبيانات والوصول"
  },
  "subject": {
   "en": "Data and Network Protection · Identity and Access Management",
   "ar": "حماية البيانات والشبكات · إدارة الوصول والصلاحيات"
  },
  "medal": {
   "en": "Network Defense Medal",
   "ar": "ميدالية الدفاع عن الشبكة"
  },
  "topics": [
   {
    "en": "Network zones and segmentation",
    "ar": "مناطق الشبكة والتقسيم"
   },
   {
    "en": "Firewalls, IDS and IPS",
    "ar": "جدران الحماية وأنظمة كشف ومنع التسلل"
   },
   {
    "en": "Encryption, hashing and encoding",
    "ar": "التشفير والبصمة الرقمية والترميز"
   },
   {
    "en": "Protecting data through its life",
    "ar": "حماية البيانات طوال حياتها"
   },
   {
    "en": "Authentication and multi-factor authentication",
    "ar": "المصادقة والمصادقة متعددة العوامل"
   },
   {
    "en": "Least privilege and access review",
    "ar": "أقل صلاحية ومراجعة الوصول"
   }
  ],
  "objectives": [
   {
    "en": "Place firewall, WAF, segmentation, IDS/IPS and MFA so that every route to a critical asset is covered.",
    "ar": "يضع جدار الحماية وجدار تطبيقات الويب والتقسيم وأنظمة كشف ومنع التسلل والمصادقة المتعددة بحيث يُغطى كل مسار نحو الأصل الحرج."
   },
   {
    "en": "Find four security problems in a captured traffic file using display filters.",
    "ar": "يكتشف أربع مشكلات أمنية في ملف حركة شبكة باستخدام مرشحات العرض."
   },
   {
    "en": "Choose encryption, hashing or encoding correctly for six situations.",
    "ar": "يختار التشفير أو البصمة الرقمية أو الترميز اختياراً صحيحاً في ست حالات."
   },
   {
    "en": "Apply least privilege to eight accounts and justify each decision.",
    "ar": "يطبق مبدأ أقل صلاحية على ثمانية حسابات ويبرر كل قرار."
   },
   {
    "en": "Investigate a suspicious email using sender, link and authentication evidence, and choose the full response.",
    "ar": "يحقق في رسالة مشبوهة باستخدام أدلة المرسل والرابط والمصادقة ويختار الاستجابة الكاملة."
   }
  ],
  "exercises": [
   {
    "id": "3.1",
    "title": {
     "en": "Lab: Network Guardian",
     "ar": "مختبر: حارس الشبكة"
    }
   },
   {
    "id": "3.2",
    "title": {
     "en": "Lab: Traffic Detective",
     "ar": "مختبر: محقق الشبكة"
    }
   },
   {
    "id": "3.3",
    "title": {
     "en": "Lab: Encrypted or only hidden? (The Weak Key)",
     "ar": "مختبر: مشفّر أم مخفي فقط؟ (المفتاح الضعيف)"
    }
   },
   {
    "id": "3.4",
    "title": {
     "en": "Access Control Review",
     "ar": "مراجعة ضوابط الوصول"
    }
   },
   {
    "id": "3.5",
    "title": {
     "en": "Lab: Phishing Hunter",
     "ar": "مختبر: صائد التصيّد"
    }
   }
  ],
  "labs": [
   {
    "title": {
     "en": "Network Guardian",
     "ar": "حارس الشبكة"
    },
    "href": "/challenge/network-guardian",
    "exercise": "3.1",
    "isNew": false,
    "desc": {
     "en": "Protect the customer database in three missions with a limited number of controls.",
     "ar": "حماية قاعدة بيانات العملاء في ثلاث مهام بعدد محدود من الضوابط."
    }
   },
   {
    "title": {
     "en": "Traffic Detective",
     "ar": "محقق الشبكة"
    },
    "href": "/labs/digital-asset-protection/traffic-detective",
    "exercise": "3.2",
    "isNew": true,
    "desc": {
     "en": "Use display filters on 81 synthetic packets to find four problems.",
     "ar": "استخدام مرشحات العرض على 81 حزمة اصطناعية لاكتشاف أربع مشكلات."
    }
   },
   {
    "title": {
     "en": "CTF: The Weak Key",
     "ar": "تحدي: المفتاح الضعيف"
    },
    "href": "/labs/ctf/crypto-weak-key",
    "exercise": "3.3",
    "isNew": false,
    "desc": {
     "en": "Choose the right protection for six cases, then prove that encoding is not encryption.",
     "ar": "اختيار الحماية المناسبة لست حالات، ثم إثبات أن الترميز ليس تشفيراً."
    }
   },
   {
    "title": {
     "en": "Access Review",
     "ar": "مراجعة الصلاحيات"
    },
    "href": "/labs/digital-asset-protection/access-review",
    "exercise": "3.4",
    "isNew": true,
    "desc": {
     "en": "Decide keep, reduce or remove for eight accounts.",
     "ar": "قرار الإبقاء أو التقليص أو الإلغاء لثمانية حسابات."
    }
   },
   {
    "title": {
     "en": "Phishing Hunter",
     "ar": "صائد التصيّد"
    },
    "href": "/challenge/first-defender",
    "exercise": "3.5",
    "isNew": false,
    "desc": {
     "en": "Investigate a suspicious email and choose a response that really removes the attacker.",
     "ar": "التحقيق في رسالة مشبوهة واختيار استجابة تُخرج المهاجم فعلياً."
    }
   }
  ],
  "files": {
   "workbook": {
    "en": "CyberAbeer_Day3_Trainee_EN_v1.0.pdf",
    "ar": "CyberAbeer_Day3_Trainee_AR_v1.0.pdf"
   },
   "exercises": {
    "en": "CyberAbeer_Day3_Exercises_EN_v1.0.pdf",
    "ar": "CyberAbeer_Day3_Exercises_AR_v1.0.pdf"
   }
  }
 },
 {
  "n": 4,
  "title": {
   "en": "Incident Response and Cyber Defence",
   "ar": "الاستجابة للحوادث والدفاع السيبراني"
  },
  "subject": {
   "en": "Incident Response and Management",
   "ar": "الاستجابة للحوادث وإدارتها"
  },
  "medal": {
   "en": "Incident Commander Medal",
   "ar": "ميدالية قائد الحوادث"
  },
  "topics": [
   {
    "en": "Event, alert, incident",
    "ar": "الحدث والتنبيه والحادث"
   },
   {
    "en": "The incident response lifecycle",
    "ar": "دورة حياة الاستجابة للحوادث"
   },
   {
    "en": "Monitoring, detection and triage",
    "ar": "المراقبة والكشف والفرز"
   },
   {
    "en": "Containment decisions",
    "ar": "قرارات الاحتواء"
   },
   {
    "en": "Evidence preservation",
    "ar": "حفظ الأدلة"
   },
   {
    "en": "Eradication, recovery and lessons",
    "ar": "الإزالة والتعافي والدروس"
   }
  ],
  "objectives": [
   {
    "en": "Order the incident response activities and explain the purpose of each.",
    "ar": "يرتب أنشطة الاستجابة للحوادث ويشرح غرض كل منها."
   },
   {
    "en": "Classify six events by severity using defined criteria, with at least five correct.",
    "ar": "يصنف ستة أحداث حسب الخطورة وفق معايير محددة، بخمس إجابات صحيحة على الأقل."
   },
   {
    "en": "Triage five security alerts and separate real attacks from false alarms using evidence.",
    "ar": "يفرز خمسة تنبيهات أمنية ويميز الهجمات الحقيقية من الإنذارات الكاذبة بالدليل."
   },
   {
    "en": "Lead or support a ransomware response without destroying evidence.",
    "ar": "يقود الاستجابة لهجوم فدية أو يدعمها دون إتلاف الأدلة."
   },
   {
    "en": "Write an incident report and a public holding statement that contain facts only.",
    "ar": "يكتب تقرير حادث وبياناً أولياً للجمهور يتضمنان الحقائق فقط."
   }
  ],
  "exercises": [
   {
    "id": "4.1",
    "title": {
     "en": "Classify the event",
     "ar": "تصنيف الحدث"
    }
   },
   {
    "id": "4.2",
    "title": {
     "en": "Lab: SOC Night Shift",
     "ar": "مختبر: مناوبة SOC الليلية"
    }
   },
   {
    "id": "4.3",
    "title": {
     "en": "Lab: Suspicious Log",
     "ar": "مختبر: السجل المشبوه"
    }
   },
   {
    "id": "4.4",
    "title": {
     "en": "Ransomware Tabletop and Response Checklist",
     "ar": "محاكاة الفدية وقائمة الاستجابة"
    }
   },
   {
    "id": "4.5",
    "title": {
     "en": "Incident Report and Holding Statement",
     "ar": "تقرير الحادث والبيان الأولي"
    }
   }
  ],
  "labs": [
   {
    "title": {
     "en": "SOC Night Shift",
     "ar": "مناوبة SOC الليلية"
    },
    "href": "/challenge/soc-night-shift",
    "exercise": "4.2",
    "isNew": false,
    "desc": {
     "en": "Triage five alerts and escalate only the real attacks.",
     "ar": "فرز خمسة تنبيهات وتصعيد الهجمات الحقيقية فقط."
    }
   },
   {
    "title": {
     "en": "CTF: Suspicious Log",
     "ar": "تحدي: السجل المشبوه"
    },
    "href": "/labs/ctf/forensics-suspicious-log",
    "exercise": "4.3",
    "isNew": false,
    "desc": {
     "en": "Find the odd log line, decode it and document the evidence properly.",
     "ar": "العثور على السطر الغريب وفك ترميزه وتوثيق الدليل بشكل صحيح."
    }
   },
   {
    "title": {
     "en": "Tabletop Exercise: Ransomware",
     "ar": "تمرين المحاكاة: الفدية"
    },
    "href": "/for-organizations/tabletop-exercise",
    "exercise": "4.4",
    "isNew": false,
    "desc": {
     "en": "Lead Long Ling through a ransomware attack with four timed injects.",
     "ar": "قيادة هيئة لونج لينج خلال هجوم فدية بأربعة أحداث موقوتة."
    }
   }
  ],
  "files": {
   "workbook": {
    "en": "CyberAbeer_Day4_Trainee_EN_v1.0.pdf",
    "ar": "CyberAbeer_Day4_Trainee_AR_v1.0.pdf"
   },
   "exercises": {
    "en": "CyberAbeer_Day4_Exercises_EN_v1.0.pdf",
    "ar": "CyberAbeer_Day4_Exercises_AR_v1.0.pdf"
   }
  }
 },
 {
  "n": 5,
  "title": {
   "en": "Business Continuity and Disaster Recovery",
   "ar": "استمرارية الأعمال والتعافي من الكوارث"
  },
  "subject": {
   "en": "Business Continuity and Disaster Recovery",
   "ar": "استمرارية الأعمال والتعافي"
  },
  "medal": {
   "en": "Business Resilience Medal",
   "ar": "ميدالية مرونة الأعمال"
  },
  "topics": [
   {
    "en": "Business continuity management",
    "ar": "إدارة استمرارية الأعمال"
   },
   {
    "en": "Business impact analysis",
    "ar": "تحليل أثر الأعمال"
   },
   {
    "en": "RTO, RPO and MTD",
    "ar": "RTO وRPO وMTD"
   },
   {
    "en": "Backup strategy",
    "ar": "استراتيجية النسخ الاحتياطي"
   },
   {
    "en": "Disaster recovery planning",
    "ar": "تخطيط التعافي من الكوارث"
   },
   {
    "en": "Resilience and integrated governance",
    "ar": "المرونة والحوكمة المتكاملة"
   }
  ],
  "objectives": [
   {
    "en": "Complete a business impact analysis for six services and rank them by maximum tolerable downtime.",
    "ar": "يستكمل تحليل أثر الأعمال لست خدمات ويرتبها حسب أقصى مدة توقف محتملة."
   },
   {
    "en": "Calculate whether a backup and restore design meets a given RTO and RPO, with four of five correct.",
    "ar": "يحسب مدى تحقيق تصميم النسخ والاستعادة لقيم RTO وRPO، بأربع إجابات صحيحة من خمس."
   },
   {
    "en": "Draft a disaster recovery plan with restore order, roles, dependencies and a test date.",
    "ar": "يعدّ مسودة خطة تعافٍ تتضمن ترتيب الاستعادة والأدوار والاعتماديات وموعد الاختبار."
   },
   {
    "en": "Combine asset, risk, control, incident and recovery decisions in one executive scenario.",
    "ar": "يجمع قرارات الأصول والمخاطر والضوابط والحوادث والتعافي في سيناريو تنفيذي واحد."
   },
   {
    "en": "Commit to three workplace actions for the next 30 days, each with an owner and date.",
    "ar": "يلتزم بثلاثة إجراءات في عمله خلال 30 يوماً، لكل منها مالك وتاريخ."
   }
  ],
  "exercises": [
   {
    "id": "5.1",
    "title": {
     "en": "Business Impact Analysis",
     "ar": "تحليل أثر الأعمال"
    }
   },
   {
    "id": "5.2",
    "title": {
     "en": "RTO/RPO Worksheet",
     "ar": "ورقة حساب RTO وRPO"
    }
   },
   {
    "id": "5.3",
    "title": {
     "en": "Recovery Commander and Disaster Recovery Plan",
     "ar": "قائد التعافي وخطة التعافي من الكوارث"
    }
   },
   {
    "id": "5.4",
    "title": {
     "en": "Final Challenge: Operation Safe Harbour",
     "ar": "التحدي النهائي: عملية الملاذ الآمن"
    }
   },
   {
    "id": "5.5",
    "title": {
     "en": "Executive Decision Presentation",
     "ar": "عرض القرار التنفيذي"
    }
   }
  ],
  "labs": [
   {
    "title": {
     "en": "Recovery Commander",
     "ar": "قائد التعافي"
    },
    "href": "/labs/digital-asset-protection/recovery-commander",
    "exercise": "5.3",
    "isNew": true,
    "desc": {
     "en": "Set the restore order for seven services and watch the timeline.",
     "ar": "تحديد ترتيب استعادة سبع خدمات ومشاهدة الجدول الزمني."
    }
   }
  ],
  "files": {
   "workbook": {
    "en": "CyberAbeer_Day5_Trainee_EN_v1.0.pdf",
    "ar": "CyberAbeer_Day5_Trainee_AR_v1.0.pdf"
   },
   "exercises": {
    "en": "CyberAbeer_Day5_Exercises_EN_v1.0.pdf",
    "ar": "CyberAbeer_Day5_Exercises_AR_v1.0.pdf"
   }
  }
 }
];
