import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Briefcase, Users, Clock, Trash2, Loader2, FileText, ExternalLink } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Job {
  id: string;
  title: string;
  company_name: string;
  location: string;
  job_type: string;
  category: string;
  is_active: boolean;
  created_at: string;
  applications?: { count: number }[];
}

interface Application {
  id: string;
  cover_letter: string | null;
  resume_url: string | null;
  status: string;
  created_at: string;
  job: { title: string };
  applicant: { full_name: string | null; email: string | null; resume_url: string | null; phone: string | null; skills: string[] | null; bio: string | null };
}

const jobSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().min(20, "Description must be at least 20 characters"),
  company_name: z.string().min(2, "Company name is required"),
  location: z.string().min(2, "Location is required"),
  job_type: z.string(),
  category: z.string(),
  salary_min: z.number().optional(),
  salary_max: z.number().optional(),
  requirements: z.string().optional(),
  benefits: z.string().optional(),
});

const categories = ["Technology", "Design", "Marketing", "Sales", "Finance", "Healthcare", "Education", "Other"];
const jobTypes = ["full-time", "part-time", "contract", "internship", "remote"];

const EmployerDashboard = () => {
  const { user, role, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    company_name: "",
    location: "",
    job_type: "full-time",
    category: "Technology",
    salary_min: "",
    salary_max: "",
    requirements: "",
    benefits: "",
  });

  useEffect(() => {
    if (!authLoading && (!user || role !== "employer")) {
      navigate("/auth");
    }
  }, [user, role, authLoading, navigate]);

  useEffect(() => {
    if (user && role === "employer") {
      fetchJobs();
      fetchApplications();
    }
  }, [user, role]);

  const fetchJobs = async () => {
    const { data } = await supabase
      .from("jobs")
      .select("*, applications(count)")
      .eq("employer_id", user?.id)
      .order("created_at", { ascending: false });

    if (data) {
      setJobs(data);
    }
    setLoading(false);
  };

  const fetchApplications = async () => {
    // First get all job IDs for this employer
    const { data: employerJobs } = await supabase
      .from("jobs")
      .select("id")
      .eq("employer_id", user?.id);

    if (!employerJobs || employerJobs.length === 0) {
      setApplications([]);
      return;
    }

    const jobIds = employerJobs.map(j => j.id);

    // Then fetch applications for those jobs
    const { data } = await supabase
      .from("applications")
      .select(`
        id,
        cover_letter,
        resume_url,
        status,
        created_at,
        job_id,
        applicant_id
      `)
      .in("job_id", jobIds)
      .order("created_at", { ascending: false });

    if (data && data.length > 0) {
      // Fetch job titles and applicant profiles separately
      const uniqueJobIds = [...new Set(data.map(a => a.job_id))];
      const uniqueApplicantIds = [...new Set(data.map(a => a.applicant_id).filter(Boolean))];

      const [jobsResult, profilesResult] = await Promise.all([
        supabase.from("jobs").select("id, title").in("id", uniqueJobIds),
        supabase.from("profiles").select("user_id, full_name, email, phone, skills, bio, resume_url").in("user_id", data.map(a => a.applicant_id))
      ]);

      const jobsMap = new Map(jobsResult.data?.map(j => [j.id, j]) || []);
      const profilesMap = new Map(profilesResult.data?.map(p => [p.user_id, p]) || []);

      const enrichedApplications = data.map(app => ({
        ...app,
        job: jobsMap.get(app.job_id) || { title: "Unknown Job" },
        applicant: profilesMap.get(app.applicant_id) || { full_name: null, email: null, phone: null, skills: null, bio: null, resume_url: null }
      }));

      setApplications(enrichedApplications as unknown as Application[]);
    } else {
      setApplications([]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      jobSchema.parse({
        ...formData,
        salary_min: formData.salary_min ? parseInt(formData.salary_min) : undefined,
        salary_max: formData.salary_max ? parseInt(formData.salary_max) : undefined,
      });
      setErrors({});
    } catch (err) {
      if (err instanceof z.ZodError) {
        const newErrors: Record<string, string> = {};
        err.errors.forEach((e) => {
          if (e.path[0]) {
            newErrors[e.path[0] as string] = e.message;
          }
        });
        setErrors(newErrors);
        return;
      }
    }

    setSubmitting(true);

    const { error } = await supabase.from("jobs").insert({
      employer_id: user?.id,
      title: formData.title,
      description: formData.description,
      company_name: formData.company_name,
      location: formData.location,
      job_type: formData.job_type,
      category: formData.category,
      salary_min: formData.salary_min ? parseInt(formData.salary_min) : null,
      salary_max: formData.salary_max ? parseInt(formData.salary_max) : null,
      requirements: formData.requirements ? formData.requirements.split("\n").filter(Boolean) : null,
      benefits: formData.benefits ? formData.benefits.split("\n").filter(Boolean) : null,
    });

    if (error) {
      toast({
        title: "Failed to post job",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Job posted!",
        description: "Your job listing is now live.",
      });
      setDialogOpen(false);
      setFormData({
        title: "",
        description: "",
        company_name: "",
        location: "",
        job_type: "full-time",
        category: "Technology",
        salary_min: "",
        salary_max: "",
        requirements: "",
        benefits: "",
      });
      fetchJobs();
    }

    setSubmitting(false);
  };

  const deleteJob = async (jobId: string) => {
    const { error } = await supabase.from("jobs").delete().eq("id", jobId);

    if (!error) {
      toast({ title: "Job deleted" });
      fetchJobs();
    }
  };

  const updateApplicationStatus = async (appId: string, status: string) => {
    const { error } = await supabase
      .from("applications")
      .update({ status })
      .eq("id", appId);

    if (!error) {
      toast({ title: "Status updated" });
      fetchApplications();
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="font-display text-3xl font-bold text-foreground mb-2">
                Employer Dashboard
              </h1>
              <p className="text-muted-foreground">
                Manage your job postings and applications
              </p>
            </div>
            
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="w-4 h-4" />
                  Post New Job
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Post a New Job</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">Job Title</Label>
                      <Input
                        id="title"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        placeholder="e.g. Senior Developer"
                        className={errors.title ? "border-destructive" : ""}
                      />
                      {errors.title && <p className="text-sm text-destructive">{errors.title}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="company">Company Name</Label>
                      <Input
                        id="company"
                        value={formData.company_name}
                        onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                        placeholder="Your company"
                        className={errors.company_name ? "border-destructive" : ""}
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="location">Location</Label>
                      <Input
                        id="location"
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        placeholder="e.g. New York, NY or Remote"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Job Type</Label>
                      <Select value={formData.job_type} onValueChange={(v) => setFormData({ ...formData, job_type: v })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {jobTypes.map((t) => (
                            <SelectItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Category</Label>
                      <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((c) => (
                            <SelectItem key={c} value={c}>{c}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Salary Range</Label>
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          value={formData.salary_min}
                          onChange={(e) => setFormData({ ...formData, salary_min: e.target.value })}
                          placeholder="Min"
                        />
                        <Input
                          type="number"
                          value={formData.salary_max}
                          onChange={(e) => setFormData({ ...formData, salary_max: e.target.value })}
                          placeholder="Max"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Job Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Describe the role and responsibilities..."
                      rows={4}
                      className={errors.description ? "border-destructive" : ""}
                    />
                    {errors.description && <p className="text-sm text-destructive">{errors.description}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="requirements">Requirements (one per line)</Label>
                    <Textarea
                      id="requirements"
                      value={formData.requirements}
                      onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                      placeholder="5+ years experience&#10;Strong communication skills&#10;Bachelor's degree"
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="benefits">Benefits (one per line)</Label>
                    <Textarea
                      id="benefits"
                      value={formData.benefits}
                      onChange={(e) => setFormData({ ...formData, benefits: e.target.value })}
                      placeholder="Health insurance&#10;401k matching&#10;Remote work"
                      rows={3}
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? "Posting..." : "Post Job"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <Tabs defaultValue="jobs">
            <TabsList className="mb-6">
              <TabsTrigger value="jobs" className="gap-2">
                <Briefcase className="w-4 h-4" />
                My Jobs ({jobs.length})
              </TabsTrigger>
              <TabsTrigger value="applications" className="gap-2">
                <Users className="w-4 h-4" />
                Applications ({applications.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="jobs">
              {jobs.length === 0 ? (
                <div className="text-center py-16 bg-card rounded-xl border border-border">
                  <Briefcase className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-4">No job postings yet</p>
                  <Button onClick={() => setDialogOpen(true)}>Post Your First Job</Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {jobs.map((job) => (
                    <div
                      key={job.id}
                      className="bg-card rounded-xl border border-border p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div>
                        <h3 className="font-semibold text-lg text-foreground">{job.title}</h3>
                        <p className="text-muted-foreground">{job.company_name} • {job.location}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="secondary">{job.category}</Badge>
                          <Badge variant={job.is_active ? "default" : "outline"}>
                            {job.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-foreground">
                            {job.applications?.[0]?.count || 0}
                          </p>
                          <p className="text-sm text-muted-foreground">Applications</p>
                        </div>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => deleteJob(job.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="applications">
              {applications.length === 0 ? (
                <div className="text-center py-16 bg-card rounded-xl border border-border">
                  <Users className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No applications received yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="bg-card rounded-xl border border-border p-6"
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-4">
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg text-foreground">
                            {app.applicant?.full_name || "Unknown Applicant"}
                          </h3>
                          <p className="text-muted-foreground">{app.applicant?.email}</p>
                          {app.applicant?.phone && (
                            <p className="text-sm text-muted-foreground">Phone: {app.applicant.phone}</p>
                          )}
                          <p className="text-sm text-muted-foreground mt-1">
                            Applied for: <span className="text-foreground">{app.job?.title}</span>
                          </p>
                          {app.applicant?.skills && app.applicant.skills.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {app.applicant.skills.slice(0, 5).map((skill, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs">{skill}</Badge>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                          {(app.resume_url || app.applicant?.resume_url) && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-2"
                              asChild
                            >
                              <a 
                                href={app.resume_url || app.applicant?.resume_url || ""} 
                                target="_blank" 
                                rel="noopener noreferrer"
                              >
                                <FileText className="w-4 h-4" />
                                View Resume
                              </a>
                            </Button>
                          )}
                          <Select
                            value={app.status}
                            onValueChange={(v) => updateApplicationStatus(app.id, v)}
                          >
                            <SelectTrigger className="w-36">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="reviewed">Reviewed</SelectItem>
                              <SelectItem value="shortlisted">Shortlisted</SelectItem>
                              <SelectItem value="rejected">Rejected</SelectItem>
                              <SelectItem value="hired">Hired</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      
                      {app.applicant?.bio && (
                        <div className="bg-secondary/30 rounded-lg p-4 mb-3">
                          <p className="text-sm font-medium text-foreground mb-1">About</p>
                          <p className="text-sm text-muted-foreground">{app.applicant.bio}</p>
                        </div>
                      )}
                      
                      {app.cover_letter && (
                        <div className="bg-secondary/50 rounded-lg p-4">
                          <p className="text-sm font-medium text-foreground mb-1">Cover Letter</p>
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{app.cover_letter}</p>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-1 text-sm text-muted-foreground mt-4">
                        <Clock className="w-4 h-4" />
                        <span>{formatDistanceToNow(new Date(app.created_at), { addSuffix: true })}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
};

export default EmployerDashboard;
