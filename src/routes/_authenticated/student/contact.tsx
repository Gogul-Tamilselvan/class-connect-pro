import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/dashboard-ui";
import { Button } from "@/components/ui/button";
import { MessageCircle, Phone, Mail, MapPin } from "lucide-react";

export const Route = createFileRoute("/_authenticated/student/contact")({ component: Page });

function Page() {
  const wa = "https://wa.me/919999999999?text=Hi%20RA%20Business%20School";
  return (
    <div>
      <PageHeader title="Contact" subtitle="Get in touch with the team" />
      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="text-base font-semibold">Contact Information</div>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex items-center gap-3"><Phone className="h-4 w-4 text-brand" />+91 99999 99999</div>
            <div className="flex items-center gap-3"><Mail className="h-4 w-4 text-brand" />support@rabusinessschool.com</div>
            <div className="flex items-center gap-3"><MapPin className="h-4 w-4 text-brand" />RA Business School, India</div>
          </div>
        </div>
        <div className="flex flex-col items-start justify-between rounded-2xl bg-gradient-to-br from-brand to-brand-light p-6 text-white shadow-sm">
          <div>
            <div className="text-base font-semibold">Chat with us on WhatsApp</div>
            <p className="mt-2 text-sm opacity-90">Have a question? Reach the support team instantly.</p>
          </div>
          <a href={wa} target="_blank" rel="noopener noreferrer" className="mt-5">
            <Button className="bg-accent text-white hover:bg-accent/90"><MessageCircle className="mr-2 h-4 w-4" />Open WhatsApp</Button>
          </a>
        </div>
      </div>
    </div>
  );
}
