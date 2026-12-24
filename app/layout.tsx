import "./globals.css";
import "./desk.css";
export const metadata = {
  title: "潜航 AI · 销售工作台",
  description: "沧汀水下科技 · 销售工作台",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
