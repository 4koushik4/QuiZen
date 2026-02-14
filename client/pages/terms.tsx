import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { BackButton } from "@/components/BackButton";

export default function Terms() {
  return (
    <div className="container max-w-4xl py-12">
      <div className="mb-8">
        <BackButton fallbackPath="/" />
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl font-bold">
            Terms & Conditions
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
              <AccordionContent className="text-sm">
                By accessing or using <strong>QuiZen</strong>, you agree to comply
                with these Terms & Conditions. If you do not agree, please do not
                use the platform.
              </AccordionContent>
            </AccordionItem>

            {/* ELIGIBILITY */}
            <AccordionItem value="eligibility">
              <AccordionTrigger>1. User Eligibility</AccordionTrigger>
              <AccordionContent className="text-sm">
                Users must have permission from their institution or organization
                to create or participate in quizzes. Misuse of the platform is
                strictly prohibited.
              </AccordionContent>
            </AccordionItem>

            {/* ACCOUNTS */}
            <AccordionItem value="accounts">
              <AccordionTrigger>2. Accounts & Access</AccordionTrigger>
              <AccordionContent>
                <ul className="list-disc pl-5 text-sm">
                  <li>Users are responsible for maintaining account security</li>
                  <li>Sharing credentials is not allowed</li>
                  <li>Guest access is limited to quiz participation</li>
                </ul>
              </AccordionContent>
            </AccordionItem>

            {/* QUIZ CREATION */}
            <AccordionItem value="quiz-creation">
              <AccordionTrigger>3. Quiz Creation & Ownership</AccordionTrigger>
              <AccordionContent className="text-sm">
                Quiz creators retain ownership of their quizzes and are responsible
                for their content, accuracy, and fairness.
              </AccordionContent>
            </AccordionItem>

            {/* PARTICIPATION */}
            <AccordionItem value="participation">
              <AccordionTrigger>4. Quiz Participation</AccordionTrigger>
              <AccordionContent className="text-sm">
                Participants must attempt quizzes honestly. Any attempt to cheat,
                manipulate scores, or disrupt quizzes may result in account
                suspension.
              </AccordionContent>
            </AccordionItem>

            {/* STOPPING QUIZZES */}
            <AccordionItem value="stopping">
              <AccordionTrigger>5. Quiz Control & Stoppage</AccordionTrigger>
              <AccordionContent className="text-sm">
                Quiz creators may stop quizzes at any time. Once stopped, no further
                submissions are allowed.
              </AccordionContent>
            </AccordionItem>

            {/* DATA */}
            <AccordionItem value="data">
              <AccordionTrigger>6. Data Usage</AccordionTrigger>
              <AccordionContent className="text-sm">
                Data collected during quizzes is used solely for analytics,
                reporting, and improving the platform.
              </AccordionContent>
            </AccordionItem>

            {/* RESTRICTIONS */}
            <AccordionItem value="restrictions">
              <AccordionTrigger>7. Prohibited Activities</AccordionTrigger>
              <AccordionContent>
                <ul className="list-disc pl-5 text-sm">
                  <li>Unauthorized access or hacking</li>
                  <li>Spamming or abuse</li>
                  <li>Data scraping or misuse</li>
                </ul>
              </AccordionContent>
            </AccordionItem>

            {/* TERMINATION */}
            <AccordionItem value="termination">
              <AccordionTrigger>8. Account Termination</AccordionTrigger>
              <AccordionContent className="text-sm">
                We reserve the right to suspend or terminate accounts that violate
                these terms without prior notice.
              </AccordionContent>
            </AccordionItem>

            {/* LIMITATION */}
            <AccordionItem value="liability">
              <AccordionTrigger>9. Limitation of Liability</AccordionTrigger>
              <AccordionContent className="text-sm">
                QuiZen is provided "as is". We are not responsible for any loss of
                data, scores, or outcomes resulting from platform usage.
              </AccordionContent>
            </AccordionItem>

            {/* CHANGES */}
            <AccordionItem value="changes">
              <AccordionTrigger>10. Changes to Terms</AccordionTrigger>
              <AccordionContent className="text-sm">
                These Terms may be updated periodically. Continued use of the
                platform indicates acceptance of the updated terms.
              </AccordionContent>
            </AccordionItem>

            {/* CONTACT */}
            <AccordionItem value="contact">
              <AccordionTrigger>11. Contact</AccordionTrigger>
              <AccordionContent className="text-sm">
                For questions regarding these Terms & Conditions, please contact
                the platform administrator.
              </AccordionContent>
            </AccordionItem>

          </Accordion>
        </CardContent>
      </Card>
    </div>
  );
}
