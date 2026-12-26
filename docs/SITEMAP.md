# IA & Sitemap

Bản đồ trang của website: có những trang nào, trang nào là trang chi tiết và
thuộc trang nào, hàng Go to (Nav) của mỗi trang sáng tab nào. Code đọc cùng
bản đồ này ở `lib/sitemap.ts`; sửa một chỗ thì sửa cả hai.

Cập nhật lần cuối: 2026-12-26.

## Cây trang

```
/                     Home       trang chủ: Hero, ExtraPoster, About, Services, Works, MoreWorks, Footer
├── /collect          Archive    trang 10 · Collect (nội dung từ Danh sách Collect, đọc ngang)
└── /works            Works      trang 08 · Gallery (chọn dự án)
    └── /works/<slug> Detail     trang 09 · Detail, một trang cho mỗi dự án (/works/01, /works/02… cũng mở được)

(địa chỉ sai)         404        trang Not here, hàng Go to mở cả ba tab (chưa có frame Figma)
/lab                  ngoài site: trang thử chuyển động, không index, không có trong Nav
/keystatic, /map      trang của chủ site (CMS, bản đồ section), chỉ người có quyền push repo dùng được
```

| Trang | Đường dẫn | Loại | Thuộc | Tên trong Nav |
|---|---|---|---|---|
| Home | `/` | trang chính | — | HOME |
| Archive | `/collect` | trang chính | — | ARCHIVE |
| Works | `/works` | trang danh sách | — | WORKS |
| Detail | `/works/<slug>` | trang chi tiết | Works | không có tab riêng |
| 404 | mọi địa chỉ không có trang | trang lỗi | — | không có tab riêng, không tab nào xám |

`/sitemap.xml` và `/robots.txt` (cho máy tìm kiếm) tự dựng từ `lib/sitemap.ts` và
Danh sách Project: thêm trang hay dự án là có, không phải sửa tay.

Một trang chỉ có một tên trong Nav. Trước 2026-12-22 trang `/collect` mang ba
tên: archive (desktop), ARCHIVES (phone, Home), Collect (Detail). Giờ mọi nơi
là ARCHIVE.

## Trạng thái tab trong Nav

| Trạng thái | Khi nào | Trông thế nào |
|---|---|---|
| active | tab là trang đang mở | xám, không cuộn chữ, cursor không đổi khi hover, `aria-current="page"` |
| parent | đang ở trang chi tiết, tab là trang danh sách chứa nó | xám, cursor không đổi khi hover, vẫn bấm được để về danh sách |
| inactive | mọi tab còn lại | hồng, cuộn chữ khi hover |

Xám là chỗ bạn đang đứng (thiết kế cố ý ngược với nav thông thường).

| Đang ở | HOME | ARCHIVE | WORKS |
|---|---|---|---|
| Home `/` | active | inactive | inactive |
| Archive `/collect` | inactive | active | inactive |
| Works `/works` | inactive | inactive | active |
| Detail `/works/<slug>` | inactive | inactive | parent |

Phone, trang Home: hàng Go to theo frame phone là ABOUT (nhảy xuống About
trong trang), ARCHIVE, WORKS. Không có tab HOME nên không tab nào xám.

## Khi thêm trang

1. Thêm trang vào `PAGES` trong `lib/sitemap.ts` (đường dẫn, tên, `parent` nếu là trang chi tiết).
2. Nếu trang có tab riêng, thêm id vào `ROW`.
3. Khai báo section và các ô của trang trong `design/site.yaml` và trang ở `pages` để CMS có nhóm và mục của trang (docs/STANDARDS.md › CMS); tên tab trong Nav là ô ở 00 · Chung › Nav.
4. Section của trang đó dựng Nav bằng `goTo("<id>")`, cả desktop lẫn phone.
5. Sửa bảng ở file này và `design/site.yaml` (block Nav của section).
