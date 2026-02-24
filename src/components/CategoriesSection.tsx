import { 
  Code, 
  PenTool, 
  TrendingUp, 
  Headphones, 
  Building2, 
  GraduationCap,
  Stethoscope,
  Truck
} from "lucide-react";

const categories = [
  { icon: Code, name: "Technology", jobs: "2,345 jobs", color: "bg-blue-500/10 text-blue-600" },
  { icon: PenTool, name: "Design", jobs: "1,234 jobs", color: "bg-pink-500/10 text-pink-600" },
  { icon: TrendingUp, name: "Marketing", jobs: "987 jobs", color: "bg-green-500/10 text-green-600" },
  { icon: Headphones, name: "Customer Service", jobs: "756 jobs", color: "bg-orange-500/10 text-orange-600" },
  { icon: Building2, name: "Finance", jobs: "654 jobs", color: "bg-purple-500/10 text-purple-600" },
  { icon: GraduationCap, name: "Education", jobs: "543 jobs", color: "bg-cyan-500/10 text-cyan-600" },
  { icon: Stethoscope, name: "Healthcare", jobs: "432 jobs", color: "bg-red-500/10 text-red-600" },
  { icon: Truck, name: "Logistics", jobs: "321 jobs", color: "bg-amber-500/10 text-amber-600" },
];

const CategoriesSection = () => {
  return (
    <section className="py-20 bg-secondary/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
            Browse by Category
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Explore opportunities across various industries and find the perfect fit for your skills
          </p>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {categories.map((category, index) => (
            <div
              key={category.name}
              className="group p-6 bg-card rounded-xl shadow-soft hover:shadow-card transition-all duration-300 cursor-pointer hover:-translate-y-1"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <div className={`w-12 h-12 rounded-xl ${category.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                <category.icon className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-foreground mb-1">{category.name}</h3>
              <p className="text-sm text-muted-foreground">{category.jobs}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CategoriesSection;
