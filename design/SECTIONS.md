<!-- Generated from design/sections.json by npm run sections. Do not edit by hand. -->

# Bản đồ section

Gọi một chỗ trên trang bằng **Section › Block**, ví dụ *Hero › Posters*, *Works › Projects*. Cùng một tên dùng ở desktop, phone, CMS, analytics và khi nhắn Claude.

## Quy tắc đặt tên

- Mỗi section có một id duy nhất, dùng y hệt ở desktop, phone, CMS, analytics và khi trao đổi.
- Tên section là chữ tiếng Anh ngắn, 1 từ. Trong CMS có số thứ tự đứng trước, theo thứ tự trên trang: 01 · Hero.
- Block là một phần nhìn thấy được trong section, gọi bằng 1 danh từ tiếng Anh: Hero › Posters.
- Label ô nhập là danh từ tiếng Việt, tối đa 3 chữ, không mô tả hành vi. Cách hiển thị, kích thước ảnh, quy tắc số lượng đặt ở hint.
- Block có cms null là phần cố định trong code (headline, nav): sửa bằng cách nhắn Claude.
- Mỗi block được đánh dấu trong markup bằng data-block="<id>" trên cả hai board, để trang /map khoanh đúng chỗ. Headline không cần đánh dấu: mọi chữ cỡ display trong section là Headline.

## Thứ tự trên trang

| # | Section | id | Trên trang thấy | CMS | Desktop | Phone |
|---|---|---|---|---|---|---|
| 01 | **Hero** | `hero` | Interface Designer · Long for Super Workaholic | 01 · Hero | `Hero.tsx` | `HeroMobile.tsx` |
| 02 | **About** | `about` | Greeting, This is Dict | 00 · Chung, 02 · About | `About.tsx` | `AboutMobile.tsx` |
| 03 | **Services** | `services` | Clients find Me For Services | 00 · Chung, 03 · Services | `Services.tsx` | `ServicesMobile.tsx` |
| 04 | **Works** | `works` | Most Works · Websites and Apps | 04 · Works | `Works.tsx` | `WorksMobile.tsx` |
| 05 | **Lively** | `lively` | Make It Lively | 05 · Lively, 00 · Chung | `Lively.tsx` | `LivelyMobile.tsx` |
| 06 | **Contact** | `contact` | This could be a GoodBye | 00 · Chung | `Contact.tsx` | `ContactMobile.tsx` |

## Block trong từng section

### 01 · Hero

| Block | Là gì | Sửa ở |
|---|---|---|
| Hero › **Headline** | Interface Designer, Long for Super Workaholic, Make Your Product Brand | Code (nhắn Claude) |
| Hero › **Nav** | Hàng Go to, link mạng xã hội và (say hola!). Link lấy từ 00 · Chung | Code (nhắn Claude) |
| Hero › **Intro** | Câu giới thiệu: Dict (aka Ngan) is an UIUX Designer… | 01 · Hero |
| Hero › **Posters** | Các tờ poster bay lên từ đáy màn hình | 01 · Hero |

**Hero › Intro: ô trong CMS**

| Key | Label | Hướng dẫn |
|---|---|---|
| `intro` | Intro | Câu giới thiệu dưới headline. |
| `intro.lead` | Tên | Chữ đậm đầu câu, ví dụ Dict. |
| `intro.quiet` | Biệt danh | Chữ nhạt ngay sau tên, ví dụ (aka Ngan). |
| `intro.rest` | Câu mô tả |  |

**Hero › Posters: ô trong CMS**

| Key | Label | Hướng dẫn |
|---|---|---|
| `items` | Posters | Luôn có 4 tờ bay cùng lúc, mỗi tờ đổi sang ảnh kế tiếp khi vòng lại. Nên có từ 4 ảnh trở lên, ít hơn sẽ thấy hai tờ trùng ảnh. Kéo để đổi thứ tự. |
| `items.title` | Tên |  |
| `items.image` | Ảnh | Ngang khoảng 1.55:1, ví dụ 1545×1000. WebP dưới 100 KB. |

### 02 · About

| Block | Là gì | Sửa ở |
|---|---|---|
| About › **Headline** | Greeting, This is… just graduated, Currently… | Code (nhắn Claude) |
| About › **Bio** | Đoạn Currently, … sửa ở 00 · Chung › Bio | 00 · Chung |
| About › **Photo** | Ảnh chân dung | 02 · About |
| About › **Button** | View detail, nút Graduation project, điểm Grade | Code (nhắn Claude) |

**About › Photo: ô trong CMS**

| Key | Label | Hướng dẫn |
|---|---|---|
| `photo` | Ảnh | Khung dọc, chủ thể ở giữa, ảnh được cắt vừa khung. |
| `photoAlt` | Mô tả ảnh | Cho người dùng trình đọc màn hình. |

### 03 · Services

| Block | Là gì | Sửa ở |
|---|---|---|
| Services › **Headline** | Clients find Me For Services | Code (nhắn Claude) |
| Services › **Bio** | Đoạn Currently, … dưới headline, sửa ở 00 · Chung › Bio | 00 · Chung |
| Services › **Cards** | Các thẻ dịch vụ chạy ngang khi cuộn | 03 · Services |

**Services › Cards: ô trong CMS**

| Key | Label | Hướng dẫn |
|---|---|---|
| `items` | Services | Service đầu tiên hiện sẵn trước khi section chạy. Thêm hay bớt thì quãng chạy tự đổi theo. |
| `items.title` | Tên |  |
| `items.body` | Mô tả |  |
| `items.image` | Ảnh | Khung dọc, ảnh được cắt vừa khung. |
| `items.alt` | Mô tả ảnh | Cho người dùng trình đọc màn hình. |

### 04 · Works

| Block | Là gì | Sửa ở |
|---|---|---|
| Works › **Headline** | Most Works, Website Design and Mobile Apps | Code (nhắn Claude) |
| Works › **Projects** | Carousel project, mỗi project có nút VIEW | 04 · Works |

**Works › Projects: ô trong CMS**

| Key | Label | Hướng dẫn |
|---|---|---|
| `items` | Projects | Thứ tự ở đây là thứ tự chạy của carousel, cả desktop và mobile. |
| `items.title` | Tên |  |
| `items.year` | Năm |  |
| `items.kind` | Loại | Ví dụ UI/UX, Web Design, Branding. |
| `items.href` | Link VIEW | Để # khi chưa có case study, nút VIEW sẽ mờ. |
| `items.image` | Thumbnail | Ngang khoảng 1.55:1, giống ảnh poster. |

### 05 · Lively

| Block | Là gì | Sửa ở |
|---|---|---|
| Lively › **Headline** | Make It Lively, My partner… | Code (nhắn Claude) |
| Lively › **Notes** | 4 thẻ ghi chú màu lime và kem | 05 · Lively |
| Lively › **Bio** | Đoạn My partner, The best is yet to come, sửa ở 00 · Chung › Bio | 00 · Chung |

**Lively › Notes: ô trong CMS**

| Key | Label | Hướng dẫn |
|---|---|---|
| `items` | Notes | Luôn đủ 4 note: desktop dùng cả 4, mobile dùng 3 note đầu. |
| `items.tone` | Màu |  |
| `items.label` | Nhãn | Dòng chữ nhỏ trên cùng của note. |
| `items.title` | Tiêu đề | Xuống dòng ở đâu thì trên note xuống dòng ở đó. |
| `items.body` | Nội dung |  |

### 06 · Contact

| Block | Là gì | Sửa ở |
|---|---|---|
| Contact › **Headline** | This could be a GoodBye, A Chance For Us to say… | Code (nhắn Claude) |
| Contact › **Card** | Thẻ contact: email và bio, sửa ở 00 · Chung | 00 · Chung |
| Contact › **Links** | Hàng Go to: mạng xã hội và dòng Zalo, sửa ở 00 · Chung | 00 · Chung |


## 00 · Chung

Nội dung dùng ở nhiều section. Contact không có ô riêng, lấy hết ở đây.

| Key | Label | Hướng dẫn |
|---|---|---|
| `bio` | Bio | Đoạn văn dùng ở About › Bio, Services › Bio, Lively › Bio và Contact › Card. |
| `email` | Email | Hiện ở Hero › Nav và Contact › Card. |
| `zalo` | Zalo | Dòng cạnh hàng mạng xã hội ở Contact › Links, ví dụ or Zalo (0966…). |
| `socials` | Mạng xã hội | Hiện ở Hero › Nav và Contact › Links. |
| `socials.label` | Tên |  |
| `socials.href` | Link |  |
