import { UserPlus, Search, FileCheck, Briefcase } from "lucide-react";

const steps = [
  {
    icon: UserPlus,
    title: "Create Account",
    description: "Sign up and build your professional profile in minutes",
  },
  {
    icon: Search,
    title: "Search Jobs",
    description: "Browse thousands of opportunities matching your skills",
  },
  {
    icon: FileCheck,
    title: "Apply Easily",
    description: "Submit applications with one click using your profile",
  },
  {
    icon: Briefcase,
    title: "Get Hired",
    description: "Connect with employers and land your dream job",
  },
];

const HowItWorks = () => {
  return (
    <section className="py-20 bg-secondary/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
            How It Works
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Finding your dream job has never been easier. Follow these simple steps to get started.
          </p>
        </div>
        
        <div className="grid md:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <div key={step.title} className="relative text-center">
              {index < steps.length - 1 && (
                <div className="hidden md:block absolute top-10 left-[60%] w-[80%] h-0.5 bg-border">
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-primary" />
                </div>
              )}
              
              <div className="relative inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-primary/10 mb-6 group hover:bg-primary transition-colors duration-300">
                <step.icon className="w-8 h-8 text-primary group-hover:text-primary-foreground transition-colors" />
                <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center">
                  {index + 1}
                </span>
              </div>
              
              <h3 className="font-semibold text-lg text-foreground mb-2">{step.title}</h3>
              <p className="text-muted-foreground">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
