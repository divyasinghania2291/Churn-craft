import "@fontsource/anton/latin.css";
import "@fontsource-variable/dm-sans/index.css";
import "./style.css";
export const metadata = { title: "Churn & Craft — Every scoop is a forecast" };
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
