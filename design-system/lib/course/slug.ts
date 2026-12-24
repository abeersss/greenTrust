/** URL part of an exercise page: 1.4 becomes exercise-1-4. */
export const exerciseSlug = (id: string) => `exercise-${id.replace(".", "-")}`;
