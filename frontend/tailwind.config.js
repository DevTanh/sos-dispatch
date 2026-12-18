/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    // Một thang bo góc duy nhất: điều khiển 3px, khung lớn 6px, không dùng pill
    borderRadius: { none: '0', sm: '2px', DEFAULT: '3px', md: '3px', lg: '6px', full: '9999px' },
    extend: {
      colors: {
        ink: '#1E2A27',      // mực: chữ, nút chính
        paper: '#E6E9E1',    // nền làm việc (giấy bản đồ)
        panel: '#F5F6F1',    // mặt bảng
        line: '#C5CBBE',     // đường kẻ
        muted: '#596560',    // chữ phụ
        signal: { DEFAULT: '#C7281F', dark: '#A31E16' }, // SOS, khẩn cấp
        warn: { DEFAULT: '#E0A100', ink: '#7D5300' },    // trung bình, chờ
        ok: { DEFAULT: '#1F6F5C', dark: '#17594A' },     // sẵn sàng, đang xử lý, liên kết
      },
      fontFamily: {
        sans: ['Barlow', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
        cond: ['"Barlow Semi Condensed"', 'Barlow', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
