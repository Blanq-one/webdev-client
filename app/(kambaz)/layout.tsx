import { ReactNode } from "react";
import "./kambaz.css";
import KambazNavigation from "./Navigation";
import SessionRestorer from "./account/SessionRestorer";
export default function KambazLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <div id="wd-kambaz" className="font-sans">
      <SessionRestorer />
      <KambazNavigation />
      <div className="wd-main-content-offset p-3">{children}</div>
    </div>
  );
}
