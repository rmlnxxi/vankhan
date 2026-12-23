# vankhan.org - Project Guidelines

## Project Overview

**vankhan.org** là một website cung cấp các bài văn khấn truyền thống Việt Nam, lịch âm, ngày hoàng đạo và giờ hoàng đạo cho người dùng Việt Nam.

**Design Reference:** www.xemlicham.com (nhẹ nhàng, cổ điển, tối giản)

## Design & UX Principles

### Visual Design
- **Color Palette:** Xanh lá cây (primary), trắng (background), xám nhạt (accents), vàng/gold (highlights)
- **Typography:** Font serif cho tiêu đề (cổ điển), sans-serif cho nội dung (dễ đọc)
- **Style:** Tối giản, cổ điển, nhẹ nhàng, dễ nhìn
- **Layout:** Dạng grid/card, spacing rộng rãi, không chật chội

### User Experience
- Target: Người dùng Việt Nam, chủ yếu từ 25+ tuổi quan tâm đến truyền thống
- Load time: Tối ưu cho mobile/slow network (tệp người dùng Việt Nam có nhiều dùng 3G/4G)
- Performance: Lightweight, minimal resource usage
- Accessibility: Dễ đọc, contrast tốt, responsive design

## Content Structure

### Main Features
1. **Bài Văn Khấn (Prayers/Incantations)**
   - Mùng 1, 15 hàng tháng
   - Dịp đặc biệt trong năm (Tết, Rằm tháng 7, Tết Trung Thu, etc.)
   - Các bài khấn theo mục đích (gia đình, kinh doanh, sức khỏe, etc.)

2. **Lịch Âm Dương (Lunar Calendar)**
   - Lịch âm nhu (lunar calendar view)
   - Hiển thị tương ứng lịch dương
   - Ngày hoàng đạo (auspicious days)

3. **Giờ Hoàng Đạo (Auspicious Hours)**
   - Giờ tốt trong ngày
   - Liên kết với hoạt động khác nhau

## Technical Requirements

### Tech Stack (đã chọn – 12/2026)
- **Static site generator tự viết** (`src/build/build.js`, Node, không thư viện ngoài) → HTML tĩnh cho từng trang. Mục tiêu số 1 là SEO Google.
- **Nội dung:** `content/*.json` là nguồn duy nhất, app iOS/Android sau này dùng lại.
- **Không render nội dung bằng JS**; JS chỉ dùng cho tiện ích (tab, sao chép, cỡ chữ, lịch tương tác).
- **Styling:** CSS thuần với design tokens (`src/assets/site.css`); icon SVG inline.
- Văn khấn là chức năng chính; lịch âm, giờ hoàng đạo là phụ. Xem `docs/seo-guidelines.md` trước khi thêm trang hoặc đổi URL.

### Performance Targets
- Lighthouse Score: 90+
- First Contentful Paint (FCP): < 1.5s
- Time to Interactive (TTI): < 3s
- Bundle Size: < 200KB (gzipped)

### SEO & Metadata
- Meta descriptions cho mỗi bài văn khấn
- Open Graph tags cho social sharing
- Structured data (Schema.org) cho calendar/events
- XML sitemap

## Code Standards

### File Organization
```
/vankhan.org
├── /public
│   ├── /images (optimize với WebP)
│   └── /icons
├── /src
│   ├── /pages (or /app for Next.js 13+)
│   ├── /components
│   │   ├── /ui (reusable UI components)
│   │   ├── /prayer (bài văn khấn components)
│   │   └── /calendar (lịch âm components)
│   ├── /lib
│   │   ├── lunar-calendar.js (tính toán lịch âm)
│   │   └── utils.js
│   ├── /data (JSON data for prayers, dates)
│   └── /styles
├── /docs
└── package.json
```

### Naming Conventions
- **Components:** PascalCase (`PrayerCard.jsx`, `CalendarView.jsx`)
- **Utilities:** camelCase (`calculateLunarDate.js`, `getAuspiciousHours.js`)
- **Constants:** UPPER_SNAKE_CASE (`MONTH_NAMES`, `AUSPICIOUS_HOURS`)
- **Directories:** kebab-case (`/prayer-cards`, `/calendar-data`)

### Code Quality
- Use ES6+ features
- Minimal dependencies
- Lazy loading cho components không cần thiết lúc startup
- Image optimization (responsive images, WebP format)
- Remove unused CSS/JS (tree-shaking)

## Data Management

### Lunar Calendar Data
- Use library như `lunar-typescript` hoặc calculate từ algorithm
- Cache lunar calendar data (không đổi, có thể static)
- Format: JSON cho dễ dàng query

### Prayer Content
- Format: Markdown hoặc JSON structure
- Include: Title, content, occasion, category
- Multi-language support (Tiếng Việt primary, có thể thêm English sau)

### Auspicious Days/Hours
- Database hoặc JSON file
- Include: Date, lunar date, auspicious hours, notes

## Deployment

- **Hosting:** Vercel, Netlify, or simple Node.js server
- **Domain:** vankhan.org
- **SSL:** Required (https)
- **CDN:** Optional (for images)
- **Monitoring:** Basic analytics (Google Analytics)

## Git Workflow

- **Main Branch:** `main` (production)
- **Development:** Feature branches (`feature/prayer-cards`, `feature/calendar-view`)
- **Commits:** Descriptive, in Vietnamese or English
- **PR Reviews:** Before merging to main

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari 14+, Chrome Android)

## Accessibility

- WCAG 2.1 Level AA minimum
- Semantic HTML
- ARIA labels where needed
- Keyboard navigation support
- Color contrast ratio: 4.5:1 for text

## Mobile-First Design

### Responsive Breakpoints
- **Mobile:** 320px - 767px
- **Tablet:** 768px - 1023px
- **Desktop:** 1024px+

### Mobile Testing Requirements
- Test on actual devices (iOS & Android)
- Test with slow network (3G throttling)
- Touch targets: Minimum 48px × 48px
- Viewport meta tag configured
- No horizontal scrolling
- Font sizes readable on mobile
- Images responsive (srcset, picture element)

### Mobile Checklist
- [ ] All pages render correctly on 320px width
- [ ] Touch interactions work smoothly
- [ ] Forms are easy to use on mobile
- [ ] Navigation is mobile-optimized (hamburger menu if needed)
- [ ] Performance on 3G network is acceptable

## Testing & Quality Assurance

### Screenshot Comparison Protocol
**After each major change, follow this process:**

1. **Capture Screenshots:**
   - Desktop view (1920px width)
   - Tablet view (768px width)
   - Mobile view (375px width)

2. **Compare with Design Reference:**
   - Open www.xemlicham.com screenshot at same breakpoints
   - Check color accuracy, spacing, typography
   - Verify layout alignment and proportions

3. **Tools:**
   - Use browser DevTools for responsive testing
   - Lighthouse for performance metrics
   - Mobile device simulator or real device

4. **Document:**
   - Save screenshots in `/docs/screenshots/<feature-name>/`
   - Note any deviations from design
   - Update PR description with before/after comparison

### Pre-Launch Testing Checklist
- [ ] Responsive design passes on 3 breakpoints
- [ ] Performance: Lighthouse score 90+
- [ ] Mobile: All features work on small screens
- [ ] Cross-browser: Chrome, Firefox, Safari, Edge
- [ ] Accessibility: WCAG 2.1 AA compliance
- [ ] No console errors/warnings
- [ ] Load time acceptable on 3G network
- [ ] All links and forms functional
- [ ] Images optimized (WebP, appropriate sizes)

## Notes

- Keep design clean and minimal
- Prioritize performance over features
- Test on slow network (3G simulation)
- **Screenshot comparison is mandatory after major UI changes**
- **Mobile-friendly is not optional—test continuously**
- Regular updates for lunar calendar accuracy
- Community feedback loop for prayer content
