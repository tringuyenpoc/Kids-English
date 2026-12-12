// Mã kích hoạt: 8 ký tự, bảng chữ bỏ các ký tự dễ nhầm (0/O, 1/I/L).
const ALPHABET = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/;

/** Chuẩn hóa mã người dùng gõ: bỏ khoảng trắng/gạch, viết hoa. Trả null nếu không hợp lệ. */
export function normalizeCode(input: string): string | null {
  const code = input.replace(/[\s-]/g, '').toUpperCase();
  return ALPHABET.test(code) ? code : null;
}

/** Link mở thẳng màn kích hoạt trên máy bé, vd https://.../Kids-English/#/kich-hoat?ma=ABCD2345 */
export function buildActivationLink(code: string, loc: { origin: string; pathname: string }) {
  return `${loc.origin}${loc.pathname}#/kich-hoat?ma=${encodeURIComponent(code)}`;
}
