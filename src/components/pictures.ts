// Danh mục hình minh họa. Mỗi tên ở đây phải có cách vẽ trong Picture.tsx.
// - COLORS: vẽ vệt màu
// - NUMBERS: vẽ N quả táo
// - FILES: hình SVG trong public/pictures/<tên>.svg (Twemoji, CC-BY 4.0 — xem NGUON-HINH.txt)

export const COLORS: Record<string, string> = {
  red: '#E5483A',
  blue: '#2763D8',
  green: '#2E9E5B',
  yellow: '#FFC83D',
  orange: '#FF8A1F',
  purple: '#8B4FD8',
  pink: '#FF8FB8',
  black: '#1F2A44',
  white: '#FFFFFF',
  brown: '#8B5A2B',
};

export const NUMBERS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

export const FILES = [
  'apple',
  'baby',
  'banana',
  'bird',
  'bread',
  'brother',
  'cake',
  'candy',
  'carrot',
  'cat',
  'cow',
  'dog',
  'duck',
  'ear',
  'egg',
  'elephant',
  'eye',
  'father',
  'fish',
  'foot',
  'frog',
  'grandma',
  'grandpa',
  'grapes',
  'hand',
  'leg',
  'lion',
  'milk',
  'monkey',
  'mother',
  'mouth',
  'nose',
  'pig',
  'rabbit',
  'rice',
  'sister',
  'tooth',
] as const;

export function hasPicture(name: string) {
  return name in COLORS || name in NUMBERS || (FILES as readonly string[]).includes(name);
}
