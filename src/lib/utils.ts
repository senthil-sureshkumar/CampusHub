import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getCurrentAcademicYear() {
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const startYear = currentDate.getMonth() >= 5 ? currentYear : currentYear - 1;
  return `${startYear}-${startYear + 1}`;
}

export function generateAcademicYears(count = 5) {
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const startYear = currentDate.getMonth() >= 5 ? currentYear : currentYear - 1;
  
  const years = [];
  for (let i = 0; i < count; i++) {
    years.push(`${startYear - i}-${startYear - i + 1}`);
  }
  return years;
}

export function formatDate(dateString: string | undefined | null) {
  if (!dateString) return "-";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString; // fallback
  const d = date.getDate().toString().padStart(2, '0');
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const y = date.getFullYear();
  return `${d}-${m}-${y}`;
}

export const enforceWordLimit = <T extends HTMLInputElement | HTMLTextAreaElement>(
  e: React.ChangeEvent<T>,
  maxWords: number,
  onChange?: React.ChangeEventHandler<T>
) => {
  const text = e.target.value;
  const words = text.trim() ? text.trim().split(/\s+/) : [];
  
  if (words.length > maxWords) {
    let currentWordCount = 0;
    let cutoff = text.length;
    let inWord = false;
    for (let i = 0; i < text.length; i++) {
      if (/\s/.test(text[i])) {
        inWord = false;
      } else {
        if (!inWord) {
          currentWordCount++;
          inWord = true;
        }
      }
      if (currentWordCount > maxWords) {
        cutoff = i;
        break;
      }
    }
    e.target.value = text.substring(0, cutoff);
  }
  
  if (onChange) {
    onChange(e);
  }
};
