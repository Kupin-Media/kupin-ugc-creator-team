import type { Metadata } from "next";
import LegalDoc from "../LegalDoc";
import { legalDocs } from "../legal-content";

const doc = legalDocs["consent"];

export const metadata: Metadata = { title: doc.pageTitle, description: doc.description };

export default function Page() {
  return <LegalDoc slug="consent" />;
}
