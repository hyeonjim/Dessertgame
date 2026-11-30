/** 0 이상 limit 미만의 무작위 정수 */
export function randomInteger(limit: number) {
  return Math.floor(Math.random() * limit);
}

/** 두 자리로 맞춘다 (예: 7 → '07') */
export function padTwoDigits(value: number) {
  return String(value).padStart(2, '0');
}
