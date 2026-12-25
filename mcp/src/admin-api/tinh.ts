// Phục vụ giao diện quản trị (bản build của admin/ nằm ở admin/dist) tại /quan-tri.
// - Mọi đường dẫn con không phải file thật → trả index.html (SPA tự định tuyến phía trình duyệt).
// - index.html: Cache-Control no-store (luôn nhận bản mới); assets/* có tên chứa mã băm nên cache 1 năm, immutable.
// - Mọi phản hồi có X-Robots-Tag: noindex và header bảo mật (nginx trên host chuyển thẳng /quan-tri tới đây, không qua deploy/web/bao-mat.conf).
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import express, { Router } from 'express';
import type { Config } from '../config';

/** CSP của trang quản trị: chỉ chạy script của chính trang, không cho trang khác nhúng khung. */
function cspQuanTri(config: Pick<Config, 'publicBaseUrl' | 'previewBaseUrl'>): string {
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'", // trình soạn thảo (tiptap) và Svelte chèn style lúc chạy
    `img-src 'self' data: blob: https: ${new URL(config.publicBaseUrl).origin}`, // data: mã QR 2FA; https: ảnh ngoài trong bài cũ
    `frame-src 'self' ${new URL(config.previewBaseUrl).origin}`, // nút "Review toàn màn hình" nhúng bản xem trước
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

export function trangQuanTriRouter(thuMucDist: string, config: Pick<Config, 'publicBaseUrl' | 'previewBaseUrl'>): Router {
  const r = Router();
  const dist = resolve(thuMucDist);
  const csp = cspQuanTri(config);
  r.use((_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Content-Security-Policy', csp);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  r.use(
    '/assets',
    express.static(join(dist, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false, index: false }),
    (_err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      res.status(404).type('text/plain').send('Không tìm thấy');
    },
  );
  r.get(/.*/, (_req, res) => {
    const index = join(dist, 'index.html');
    if (!existsSync(index)) {
      res.status(503).type('text/plain').send('Trang quản trị chưa được build.');
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(index);
  });
  return r;
}
