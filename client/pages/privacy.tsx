import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { BackButton } from "@/components/BackButton";

export default function Privacy() {
  return (
    <div className="container max-w-4xl py-12">
      <div className="mb-8">
        <BackButton fallbackPath="/" />
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl font-bold">
            Privacy Policy
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Effective Date: January 2026
          </p>
        </CardHeader>

        <CardContent>
          <Accordion type="multiple" className="w-full space-y-2">

            {/* INTRO */}
            <AccordionItem value="intro">
              <AccordionTrigger>Introduction</AccordionTrigger>
              <AccordionContent>
                <p className="text-sm leading-relaxed">
                  Welcome to <strong>QuiZen</strong>. Your privacy is important to us.
                  This policy explains how we collect, use, and protect your data.
                </p>
              </AccordionContent>
            </AccordionItem>

            {/* INFO COLLECTED */}
            <AccordionItem value="info">
              <AccordionTrigger>1. Information We Collect</AccordionTrigger>
              <AccordionContent className="space-y-4 text-sm">

                <div>
                  <p className="font-medium">Account Information</p>
                  <ul className="list-disc pl-5">
                    <li>Name</li>
                    <li>Email</li>
                    <li>User role</li>
                    <li>Authentication identifiers</li>
                  </ul>
                </div>

                <div>
                  <p className="font-medium">Quiz & Participation Data</p>
                  <ul className="list-disc pl-5">
                    <li>Quiz codes</li>
                    <li>Responses & scores</li>
                    <li>Attempts & time taken</li>
                  </ul>
                </div>

                <div>
                  <p className="font-medium">Automatic Data</p>
                  <ul className="list-disc pl-5">
                    <li>IP address</li>
                    <li>Device & browser info</li>
                    <li>Session logs</li>
                  </ul>
                </div>

              </AccordionContent>
            </AccordionItem>

            {/* DATA USAGE */}
            <AccordionItem value="usage">
              <AccordionTrigger>2. How We Use Your Data</AccordionTrigger>
              <AccordionContent>
                <ul className="list-disc pl-5 text-sm">
                  <li>Quiz creation & participation</li>
                  <li>Analytics & reports</li>
                  <li>Security & fraud prevention</li>
                  <li>Platform improvements</li>
                </ul>
              </AccordionContent>
            </AccordionItem>

            {/* GUEST USERS */}
            <AccordionItem value="guests">
              <AccordionTrigger>3. Guest Users</AccordionTrigger>
              <AccordionContent className="text-sm">
                Guest users may join quizzes without accounts. Their data is stored
                temporarily and cleared after quiz completion.
              </AccordionContent>
            </AccordionItem>

            {/* SECURITY */}
            <AccordionItem value="security">
              <AccordionTrigger>4. Data Storage & Security</AccordionTrigger>
              <AccordionContent>
                <ul className="list-disc pl-5 text-sm">
                  <li>Supabase secure storage</li>
                  <li>Row Level Security (RLS)</li>
                  <li>Restricted access controls</li>
                </ul>
              </AccordionContent>
            </AccordionItem>

            {/* QUIZ CONTROL */}
            <AccordionItem value="quiz-control">
              <AccordionTrigger>5. Quiz Control</AccordionTrigger>
              <AccordionContent className="text-sm">
                Quiz creators can stop quizzes at any time. Once stopped,
                participants cannot submit responses.
              </AccordionContent>
            </AccordionItem>

            {/* RETENTION */}
            <AccordionItem value="retention">
              <AccordionTrigger>6. Data Retention</AccordionTrigger>
              <AccordionContent className="text-sm">
                Data is retained only as long as required for functionality
                or legal compliance.
              </AccordionContent>
            </AccordionItem>

            {/* RIGHTS */}
            <AccordionItem value="rights">
              <AccordionTrigger>7. Your Rights</AccordionTrigger>
              <AccordionContent>
                <ul className="list-disc pl-5 text-sm">
                  <li>Access your data</li>
                  <li>Request deletion</li>
                  <li>Withdraw consent</li>
                </ul>
              </AccordionContent>
            </AccordionItem>

            {/* UPDATES */}
            <AccordionItem value="updates">
              <AccordionTrigger>8. Policy Updates</AccordionTrigger>
              <AccordionContent className="text-sm">
                We may update this policy periodically. Updates will appear on this page.
              </AccordionContent>
            </AccordionItem>

            {/* CONTACT */}
            <AccordionItem value="contact">
              <AccordionTrigger>9. Contact</AccordionTrigger>
              <AccordionContent className="text-sm">
                For privacy-related concerns, contact the platform administrator.
              </AccordionContent>
            </AccordionItem>

          </Accordion>
        </CardContent>
      </Card>
    </div>
  );
}
