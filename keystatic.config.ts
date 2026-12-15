import { config, fields, singleton } from "@keystatic/core";

/**
 * The CMS behind /keystatic.
 *
 * Every entry here is one JSON file in /content and, for pictures, one folder
 * in /public/content. lib/content.ts reads those files; the sections read
 * lib/content.ts. Saving in the admin writes the files (local mode, on
 * `npm run dev`) or commits them to GitHub (github mode, on the live site),
 * and Vercel rebuilds from that commit.
 *
 * What is not here on purpose: the big headlines, whose words are cut into
 * masked lines and placed by hand off the Figma frames, and every number in
 * design/tokens.json. Those are composition, not copy.
 */

const REPO = "dictnotd11/portd" as const;

const storage =
  process.env.NODE_ENV === "development" && !process.env.NEXT_PUBLIC_CMS_GITHUB_IN_DEV
    ? ({ kind: "local" } as const)
    : ({ kind: "github", repo: REPO } as const);

const image = (folder: string, label: string, description?: string) =>
  fields.image({
    label,
    description,
    directory: `public/content/${folder}`,
    publicPath: `/content/${folder}/`,
    validation: { isRequired: true },
  });

const text = (label: string, description?: string) =>
  fields.text({ label, description, validation: { isRequired: true } });

const longText = (label: string, description?: string) =>
  fields.text({ label, description, multiline: true, validation: { isRequired: true } });

export default config({
  storage,
  ui: {
    brand: { name: "Dict portfolio" },
    navigation: {
      "Trang": ["site", "about"],
      "Danh sách": ["posters", "services", "works", "notes"],
    },
  },
  singletons: {
    site: singleton({
      label: "Thông tin chung",
      path: "content/site",
      format: { data: "json" },
      schema: {
        intro: fields.object(
          {
            lead: text("Tên", "Chữ đậm đầu câu ở Hero, ví dụ Dict"),
            quiet: text("Phần nhạt", "Ngay sau tên, ví dụ (aka Ngan)"),
            rest: longText("Phần còn lại của câu"),
          },
          { label: "Câu giới thiệu ở Hero" },
        ),
        bio: longText("Bio", "Đoạn văn dùng ở About, Services, Contact và các thẻ ghi chú"),
        email: text("Email"),
        zalo: text("Dòng Zalo"),
        socials: fields.array(
          fields.object({ label: text("Tên mạng"), href: fields.url({ label: "Link", validation: { isRequired: true } }) }),
          { label: "Mạng xã hội", itemLabel: (p) => p.fields.label.value || "Mạng xã hội" },
        ),
      },
    }),

    about: singleton({
      label: "About",
      path: "content/about",
      format: { data: "json" },
      schema: {
        photo: image("about", "Ảnh About", "Khung dọc, chủ thể ở giữa. Ảnh được cắt vừa khung theo kiểu cover."),
        photoAlt: text("Mô tả ảnh", "Cho người dùng trình đọc màn hình"),
      },
    }),

    posters: singleton({
      label: "Poster bay ở Hero",
      path: "content/posters",
      format: { data: "json" },
      schema: {
        items: fields.array(
          fields.object({
            title: text("Tên"),
            image: image("posters", "Ảnh", "Tỉ lệ ngang khoảng 1.55:1, ví dụ 1545×1000. WebP nhẹ dưới 100KB."),
          }),
          {
            label: "Poster",
            description: "Hero luôn có 4 tờ bay cùng lúc, mỗi tờ đổi sang ảnh kế tiếp khi vòng lại. Nên có từ 4 ảnh trở lên, ít hơn thì sẽ thấy hai tờ trùng ảnh. Kéo để đổi thứ tự xuất hiện.",
            validation: { length: { min: 1 } },
            itemLabel: (p) => p.fields.title.value || "Poster" },
        ),
      },
    }),

    services: singleton({
      label: "Services",
      path: "content/services",
      format: { data: "json" },
      schema: {
        items: fields.array(
          fields.object({
            title: text("Tên dịch vụ"),
            body: longText("Mô tả"),
            image: image("services", "Ảnh", "Khung dọc. Ảnh được cắt vừa khung theo kiểu cover."),
            alt: fields.text({ label: "Mô tả ảnh" }),
          }),
          {
            label: "Dịch vụ",
            validation: { length: { min: 1 } },
            description: "Dịch vụ đầu tiên là cái hiện sẵn trước khi section chạy. Thêm hay bớt thì quãng chạy tự đổi theo.",
            itemLabel: (p) => p.fields.title.value || "Dịch vụ",
          },
        ),
      },
    }),

    works: singleton({
      label: "Works",
      path: "content/works",
      format: { data: "json" },
      schema: {
        items: fields.array(
          fields.object({
            title: text("Tên project"),
            year: text("Năm"),
            kind: text("Loại", "Ví dụ UI/UX, Web Design, Branding"),
            href: text("Link nút VIEW", "Để # khi chưa có case study"),
            image: image("works", "Thumbnail", "Tỉ lệ ngang khoảng 1.55:1, giống ảnh poster."),
          }),
          {
            label: "Project",
            validation: { length: { min: 1 } },
            description: "Thứ tự ở đây là thứ tự chạy của carousel, trên cả desktop và mobile.",
            itemLabel: (p) => p.fields.title.value || "Project",
          },
        ),
      },
    }),

    notes: singleton({
      label: "Thẻ ghi chú (Make It Lively)",
      path: "content/notes",
      format: { data: "json" },
      schema: {
        items: fields.array(
          fields.object({
            tone: fields.select({
              label: "Màu thẻ",
              options: [
                { label: "Xanh lime", value: "lime" },
                { label: "Kem", value: "cream" },
              ],
              defaultValue: "lime",
            }),
            label: text("Dòng nhỏ phía trên"),
            title: longText("Tiêu đề", "Xuống dòng ở đâu thì trên thẻ xuống dòng ở đó"),
            body: longText("Nội dung"),
          }),
          {
            label: "Thẻ",
            validation: { length: { min: 4, max: 4 } },
            description: "Luôn đủ 4 thẻ: desktop dùng cả 4, mobile dùng nội dung của 3 thẻ đầu.",
            itemLabel: (p) => p.fields.title.value.split("\n")[0] || "Thẻ",
          },
        ),
      },
    }),
  },
});
