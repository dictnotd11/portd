import type { Metadata } from "next";
import Lab from "@/components/lab/Lab";
import "./lab.css";

export const metadata: Metadata = {
  title: "Lab — poster flight",
  robots: { index: false, follow: false },
};

export default function LabPage() {
  return <Lab />;
}
