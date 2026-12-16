import type { Metadata } from "next";
import { LegalPage } from "../legal-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy">
      <p>Creators.app is a demo built for a hiring assignment. It is not a commercial service.</p>
      <p>
        It stores what you enter to make the demo work: your email or phone number, your name, username and profile
        photo, and the hours, prices and booking choices you save. Passwords are stored only as hashes.
      </p>
      <p>
        If you sign in with Google, the app receives your name, email address and profile picture, and nothing else.
      </p>
      <p>Your data is never sold or shared, and the whole database may be wiped at any time.</p>
    </LegalPage>
  );
}
