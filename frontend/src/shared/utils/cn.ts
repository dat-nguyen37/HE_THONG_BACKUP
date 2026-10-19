/** Ghép className, bỏ giá trị rỗng/false. Không merge xung đột Tailwind — truyền class ghi đè ở cuối. */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}
