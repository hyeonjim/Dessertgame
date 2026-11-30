/** 조건에 따라 변형 클래스를 덧붙인다. 변형이 있으면 'block block--modifier', 없으면 'block' */
export function withModifier(block: string, modifier: string | false | null | undefined) {
  return modifier ? `${block} ${block}--${modifier}` : block;
}
