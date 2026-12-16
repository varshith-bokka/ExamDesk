// The platform's name lives here so it can be changed in one place.
export const APP_NAME = "ExamDesk";
export const APP_TAGLINE = "Online assessments for every academic year";

export function pageHead(title: string, description: string) {
  const full = `${title} · ${APP_NAME}`;
  return {
    meta: [
      { title: full },
      { name: "description", content: description },
      { property: "og:title", content: full },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
