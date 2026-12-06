export type Category = "email" | "padlock" | "browser" | "domain";

export type Finding = {
  id: string;
  category: Category;
  status: "pass" | "warn" | "fail" | "info";
  weight: number;
  params?: Record<string, string | number>;
};

export type SiteScoreReport = {
  domain: string;
  checkedHost: string;
  checkedAt: string;
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  findings: Finding[];
};
