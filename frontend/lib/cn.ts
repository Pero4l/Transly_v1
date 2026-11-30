import { twMerge } from "tailwind-merge";

/** Joins class names, letting later Tailwind utilities override conflicting earlier ones (e.g. text colours). */
export function cn(...classes: Array<string | false | null | undefined>) {
  return twMerge(classes.filter(Boolean).join(" "));
}
