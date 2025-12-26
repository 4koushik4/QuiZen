import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { 
  Brain, 
  Zap, 
  Shield, 
  Users, 
  BarChart3, 
  CheckCircle2, 
  ArrowRight,
  Sparkles,
  FileEdit,
  Briefcase
} from "lucide-react";
import { motion } from "framer-motion";

export default function Index() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-background py-20 md:py-32">
        <div className="container relative z-10">
          <div className="mx-auto max-w-3xl text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="mb-6 inline-flex items-center rounded-full border bg-muted px-3 py-1 text-sm font-medium">
                <Sparkles className="mr-2 h-4 w-4 text-primary" />
                <span>AI-Powered Quiz Creation is here</span>
              </div>
              <h1 className="mb-6 text-4xl font-extrabold tracking-tight sm:text-6xl">
                Create Smart Quizzes — <span className="text-primary">Manual or AI Powered</span>
              </h1>
              <p className="mb-10 text-xl text-muted-foreground">
                The ultimate assessment platform for classrooms, practice, and interviews. Build quizzes in seconds with Groq AI or craft them manually.
              </p>
              <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Button size="lg" asChild className="h-12 px-8 text-base">
                  <Link to="/create">
                    Create Quiz <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild className="h-12 px-8 text-base">
                  <Link to="/join">Join Quiz</Link>
                </Button>
              </div>
            </motion.div>
          </div>
        </div>
        
        {/* Background Decoration */}
        <div className="absolute left-1/2 top-1/2 -z-10 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/5 blur-3xl" />
      </section>

      {/* Features Grid */}
      <section className="bg-muted/30 py-24">
        <div className="container">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">Everything you need for assessments</h2>
            <p className="text-lg text-muted-foreground">Powerful tools for teachers, students, and hiring managers.</p>
          </div>
          
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            <FeatureCard 
              icon={<FileEdit className="h-6 w-6 text-primary" />}
              title="Manual Quiz Builder"
              description="Full control over your questions. Support for MCQ, True/False, and Fill in the blanks."
            />
            <FeatureCard 
              icon={<Brain className="h-6 w-6 text-primary" />}
              title="AI Quiz Generator"
              description="Generate high-quality quizzes instantly using Groq API based on any topic or job role."
            />
            <FeatureCard 
              icon={<Briefcase className="h-6 w-6 text-primary" />}
              title="Interview & Practice"
              description="Specialized modes for technical interviews and student practice sessions."
            />
            <FeatureCard 
              icon={<Zap className="h-6 w-6 text-primary" />}
              title="Live & Assignment"
              description="Host live quiz sessions or assign them as homework with deadlines."
            />
            <FeatureCard 
              icon={<Shield className="h-6 w-6 text-primary" />}
              title="Secure Storage"
              description="Persistent storage with Supabase for logged-in users. History and analytics included."
            />
            <FeatureCard 
              icon={<Users className="h-6 w-6 text-primary" />}
              title="Easy Access"
              description="Join quizzes instantly with just your name. Sign up to create and manage your own quizzes."
            />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24">
        <div className="container">
          <div className="relative overflow-hidden rounded-3xl bg-primary px-8 py-16 text-center text-primary-foreground md:px-16 md:py-24">
            <div className="relative z-10 mx-auto max-w-2xl">
              <h2 className="mb-6 text-3xl font-bold tracking-tight sm:text-5xl">Ready to start your first quiz?</h2>
              <p className="mb-10 text-lg opacity-90">
                Join thousands of educators and professionals using QuiZen to create better assessments.
              </p>
              <Button size="lg" variant="secondary" asChild className="h-12 px-8 text-base font-semibold">
                <Link to="/create">Get Started for Free</Link>
              </Button>
            </div>
            {/* Decoration */}
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
          </div>
        </div>
      </section>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border bg-card p-8 transition-all hover:shadow-md">
      <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 transition-colors group-hover:bg-primary/20">
        {icon}
      </div>
      <h3 className="mb-2 text-xl font-bold">{title}</h3>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}
