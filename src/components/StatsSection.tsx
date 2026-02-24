import { Users, Briefcase, Building2, Award } from "lucide-react";

const stats = [
  { icon: Users, value: "50K+", label: "Active Job Seekers" },
  { icon: Briefcase, value: "10K+", label: "Jobs Posted" },
  { icon: Building2, value: "3K+", label: "Companies" },
  { icon: Award, value: "95%", label: "Success Rate" },
];

const StatsSection = () => {
  return (
    <section className="py-16">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center group">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-primary/10 mb-4 group-hover:bg-primary transition-colors duration-300">
                <stat.icon className="w-7 h-7 text-primary group-hover:text-primary-foreground transition-colors" />
              </div>
              <div className="font-display text-3xl md:text-4xl font-bold text-foreground mb-1">
                {stat.value}
              </div>
              <div className="text-muted-foreground">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default StatsSection;
