import { SupportLink } from "@/components/support-link";
export const metadata = { title: "Terms of Service — TrueMargin" };

export default function TermsPage() {
  return <>
    <h1>Terms of Service</h1>
    <p><em>Last updated: September 23, 2026</em></p>
    <p>By creating an account you agree to these terms. If you do not agree, do not use TrueMargin.</p>
    <h2>The service</h2>
    <p>TrueMargin imports Etsy CSV exports and calculates estimated fees, costs, profit, and margin. Figures are estimates based on your settings and the data you provide. They are not tax, legal, or accounting advice; verify important numbers with your own records or an accountant.</p>
    <h2>Your account</h2>
    <p>You must be at least 18, provide accurate information, keep your password confidential, and notify us promptly of any unauthorised use. You are responsible for all activity under your account.</p>
    <h2>Your data</h2>
    <p>You retain ownership of everything you upload. You grant us a limited licence to store and process it solely to provide the service to you. You confirm you have the right to upload your shop data, including any buyer information Etsy includes in exports.</p>
    <h2>Acceptable use</h2>
    <p>Do not attempt to access other users&apos; workspaces, probe or disrupt the service, upload malicious files, or use the service to break the law or Etsy&apos;s terms. We may suspend accounts that do.</p>
    <h2>Trial and billing</h2>
    <p>New workspaces get a free trial. After it ends, a paid subscription is required to import or edit data; existing dashboards remain viewable. Subscriptions are billed in advance by Stripe and renew automatically until cancelled from the billing page. Fees are non-refundable except where required by law.</p>
    <h2>Availability and changes</h2>
    <p>We aim for high availability but do not guarantee uninterrupted service. We may change or discontinue features with reasonable notice.</p>
    <h2>Termination</h2>
    <p>You can delete your account at any time. We may terminate accounts that violate these terms. On termination your data is deleted as described in the <a href="/privacy">Privacy Policy</a>.</p>
    <h2>Disclaimer and liability</h2>
    <p>The service is provided &quot;as is&quot;. To the maximum extent permitted by law we exclude implied warranties and limit our total liability to the fees you paid in the twelve months before the claim.</p>
    <h2>Contact</h2>
    <p><SupportLink /></p>
  </>;
}
