// Bản build thật phải dùng Svelte cho TRÌNH DUYỆT. Lấy nhầm bản máy chủ thì build vẫn "thành công" nhưng /quan-tri trắng trang
// (`mount(...) is not available on the server`), và test component không phát hiện được vì chạy ở mode test.
import { fileURLToPath } from 'node:url';
import { resolveConfig } from 'vite';
import { expect, it } from 'vitest';

it.each(['production', 'test'])('mode %s: chọn bản "browser" của thư viện', async (mode) => {
  const c = await resolveConfig({ root: fileURLToPath(new URL('..', import.meta.url)), mode, logLevel: 'silent' }, 'build', mode);
  expect(c.resolve.conditions).toContain('browser');
});
