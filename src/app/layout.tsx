import "leaflet/dist/leaflet.css";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import "./workspace.css";
import "./studio.css";
import "./forms.css";
import "./explore.css";
import "./skeleton.css";
import { brand } from "../model";
export const metadata = {
  title: brand.name + " • " + brand.meaning,
  description: "Book local help by the hour.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
