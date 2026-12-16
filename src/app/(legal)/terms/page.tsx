import type { Metadata } from "next";
import { LegalPage } from "../legal-page";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms">
      <p>Creators.app is a demo built for a hiring assignment. Use it only to try the product.</p>
      <p>
        The fans, requests, payments and refunds you see are sample data. No real money moves and no real calls take
        place.
      </p>
      <p>Accounts and data may be deleted at any time, and the demo comes with no warranty.</p>
    </LegalPage>
  );
}
