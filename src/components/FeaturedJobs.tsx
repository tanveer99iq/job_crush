import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Clock, DollarSign, Building } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";

interface Job {
  id: string;
  title: string;
  company_name: string;
  company_logo: string | null;
  location: string;
  job_type: string;
  salary_min: number | null;
  salary_max: number | null;
  requirements: string[] | null;
  created_at: string;
}

const staticJobs = [
  {
    id: "static-1",
    title: "Senior Product Designer",
    company_name: "Spotify",
    company_logo: "🎵",
    location: "New York, NY",
    job_type: "full-time",
    salary_min: 120000,
    salary_max: 180000,
    requirements: ["UI/UX", "Figma", "Remote"],
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "static-2",
    title: "Frontend Engineer",
    company_name: "Stripe",
    company_logo: "💳",
    location: "San Francisco, CA",
    job_type: "full-time",
    salary_min: 150000,
    salary_max: 200000,
    requirements: ["React", "TypeScript", "Hybrid"],
    created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "static-3",
    title: "Marketing Manager",
    company_name: "Airbnb",
    company_logo: "🏠",
    location: "Remote",
    job_type: "full-time",
    salary_min: 90000,
    salary_max: 130000,
    requirements: ["SEO", "Content", "Analytics"],
    created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

const FeaturedJobs = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    const { data, error } = await supabase
      .from("jobs")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(6);

    if (!error && data && data.length > 0) {
      setJobs(data);
    } else {
      // Show static jobs if no real jobs exist
      setJobs(staticJobs as Job[]);
    }
    setLoading(false);
  };

  const formatSalary = (min: number | null, max: number | null) => {
    if (!min && !max) return "Competitive";
    if (min && max) return `$${(min / 1000).toFixed(0)}k - $${(max / 1000).toFixed(0)}k`;
    if (min) return `From $${(min / 1000).toFixed(0)}k`;
    return `Up to $${(max! / 1000).toFixed(0)}k`;
  };

  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
          <div>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
              Featured Jobs
            </h2>
            <p className="text-muted-foreground text-lg">
              Hand-picked opportunities from top companies
            </p>
          </div>
          <Button variant="outline" className="mt-4 md:mt-0" asChild>
            <Link to="/jobs">View All Jobs</Link>
          </Button>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {jobs.map((job, index) => (
            <Link
              key={job.id}
              to={job.id.startsWith("static") ? "/jobs" : `/jobs/${job.id}`}
              className="group relative p-6 bg-card rounded-xl border border-border hover:border-primary/30 shadow-soft hover:shadow-card transition-all duration-300"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center text-2xl">
                    {job.company_logo || "🏢"}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{job.company_name}</p>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Building className="w-3 h-3" />
                      <span className="capitalize">{job.job_type}</span>
                    </div>
                  </div>
                </div>
              </div>
              
              <h3 className="font-semibold text-lg text-foreground mb-3 group-hover:text-primary transition-colors">
                {job.title}
              </h3>
              
              {job.requirements && job.requirements.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {job.requirements.slice(0, 3).map((tag) => (
                    <Badge key={tag} variant="secondary" className="font-normal">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
              
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-4">
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  <span>{job.location}</span>
                </div>
                <div className="flex items-center gap-1">
                  <DollarSign className="w-4 h-4" />
                  <span>{formatSalary(job.salary_min, job.salary_max)}</span>
                </div>
              </div>
              
              <div className="flex items-center justify-between pt-4 border-t border-border">
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  <span>{formatDistanceToNow(new Date(job.created_at), { addSuffix: true })}</span>
                </div>
                <Button size="sm">Apply Now</Button>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedJobs;
