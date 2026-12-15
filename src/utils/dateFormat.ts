const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

const THAI_MONTHS_LONG = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

function padTwo(num: number): string {
  return num < 10 ? `0${num}` : `${num}`;
}

export function toBuddhistEraYear(ceYear: number): number {
  return ceYear + 543;
}

export function formatThaiDateBE(
  isoString: string,
  variant: 'short' | 'long' = 'short'
): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '-';
  }
  const day = date.getDate();
  const month =
    variant === 'long'
      ? THAI_MONTHS_LONG[date.getMonth()]
      : THAI_MONTHS_SHORT[date.getMonth()];
  const yearBE = toBuddhistEraYear(date.getFullYear());
  return `${day} ${month} ${yearBE}`;
}

export function formatThaiDateTimeBE(
  isoString: string,
  variant: 'short' | 'long' = 'short'
): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '-';
  }
  const datePart = formatThaiDateBE(isoString, variant);
  const hours = padTwo(date.getHours());
  const minutes = padTwo(date.getMinutes());
  return `${datePart} · ${hours}:${minutes} น.`;
}
