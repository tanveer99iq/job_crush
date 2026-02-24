import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MapPin, Clock, DollarSign, Building, ArrowLeft, CheckCircle, Loader2, Upload, FileText, Trash2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Job {
  id: string;
  title: string;
  description: string;
  company_name: string;
  company_logo: string | null;
  location: string;
  job_type: string;
  salary_min: number | null;
  salary_max: number | null;
  category: string;
  requirements: string[] | null;
  benefits: string[] | null;
  created_at: string;
  employer_id: string;
}

const JobDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [profileResumeUrl, setProfileResumeUrl] = useState<string | null>(null);
  const [uploadingResume, setUploadingResume] = useState(false);

  useEffect(() => {
    if (id) {
      fetchJob();
      if (user) {
        checkExistingApplication();
        fetchProfileResume();
      }
    }
  }, [id, user]);

  const fetchJob = async () => {
    const { data, error } = await supabase
      .from("jobs")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error || !data) {
      navigate("/jobs");
      return;
    }

    setJob(data);
    setLoading(false);
  };

  const checkExistingApplication = async () => {
    const { data } = await supabase
      .from("applications")
      .select("id")
      .eq("job_id", id)
      .eq("applicant_id", user?.id)
      .maybeSingle();

    setHasApplied(!!data);
  };

  const fetchProfileResume = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("profiles")
      .select("resume_url")
      .eq("user_id", user.id)
      .maybeSingle();
    
    if (data?.resume_url) {
      setProfileResumeUrl(data.resume_url);
    }
  };

  const handleResumeSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please upload a PDF or Word document.",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload a file smaller than 5MB.",
        variant: "destructive",
      });
      return;
    }

    setResumeFile(file);
  };

  const handleApply = async () => {
    if (!user) {
      navigate("/auth");
      return;
    }

    if (role !== "job_seeker") {
      toast({
        title: "Cannot apply",
        description: "Only job seekers can apply for jobs.",
        variant: "destructive",
      });
      return;
    }

    setApplying(true);

    let resumeUrl: string | null = profileResumeUrl;

    // Upload new resume if selected
    if (resumeFile) {
      setUploadingResume(true);
      const fileExt = resumeFile.name.split('.').pop();
      const fileName = `${user.id}/application-${id}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('resumes')
        .upload(fileName, resumeFile);

      if (uploadError) {
        toast({
          title: "Resume upload failed",
          description: uploadError.message,
          variant: "destructive",
        });
        setApplying(false);
        setUploadingResume(false);
        return;
      }

      const { data: urlData } = supabase.storage
        .from('resumes')
        .getPublicUrl(fileName);

      resumeUrl = urlData.publicUrl;
      setUploadingResume(false);
    }

    const { error } = await supabase.from("applications").insert({
      job_id: id,
      applicant_id: user.id,
      cover_letter: coverLetter || null,
      resume_url: resumeUrl,
    });

    if (error) {
      toast({
        title: "Application failed",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Application submitted!",
        description: "Your application has been sent to the employer.",
      });
      setHasApplied(true);
      setDialogOpen(false);
      setResumeFile(null);
      setCoverLetter("");
    }

    setApplying(false);
  };

  const formatSalary = (min: number | null, max: number | null) => {
    if (!min && !max) return "Competitive salary";
    if (min && max) return `$${(min / 1000).toFixed(0)}k - $${(max / 1000).toFixed(0)}k per year`;
    if (min) return `From $${(min / 1000).toFixed(0)}k per year`;
    return `Up to $${(max! / 1000).toFixed(0)}k per year`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!job) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 max-w-4xl">
          <Link
            to="/jobs"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Jobs
          </Link>

          <div className="bg-card rounded-xl border border-border p-8 shadow-soft mb-6">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-6">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-xl bg-secondary flex items-center justify-center text-3xl">
                  {job.company_logo || "🏢"}
                </div>
                <div>
                  <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-2">
                    {job.title}
                  </h1>
                  <p className="text-lg text-muted-foreground">{job.company_name}</p>
                </div>
              </div>
              
              {hasApplied ? (
                <Button disabled className="gap-2">
                  <CheckCircle className="w-4 h-4" />
                  Applied
                </Button>
              ) : (
                <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="lg">Apply Now</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Apply for {job.title}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 mt-4">
                      {!user ? (
                        <div className="text-center py-4">
                          <p className="text-muted-foreground mb-4">
                            Please sign in to apply for this job.
                          </p>
                          <Button onClick={() => navigate("/auth")}>
                            Sign In
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div>
                            <label className="text-sm font-medium mb-2 block">
                              Resume
                            </label>
                            <div className="flex items-center gap-2 flex-wrap">
                              {profileResumeUrl && !resumeFile && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <FileText className="w-4 h-4" />
                                  <span>Using profile resume</span>
                                </div>
                              )}
                              {resumeFile && (
                                <div className="flex items-center gap-2 text-sm">
                                  <FileText className="w-4 h-4 text-primary" />
                                  <span className="text-foreground">{resumeFile.name}</span>
                                  <Button variant="ghost" size="sm" onClick={() => setResumeFile(null)}>
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </div>
                              )}
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => fileInputRef.current?.click()}
                                className="gap-2"
                              >
                                <Upload className="w-4 h-4" />
                                {resumeFile ? "Change" : profileResumeUrl ? "Upload Different" : "Upload Resume"}
                              </Button>
                              <input
                                ref={fileInputRef}
                                type="file"
                                accept=".pdf,.doc,.docx"
                                onChange={handleResumeSelect}
                                className="hidden"
                              />
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">PDF, DOC, DOCX. Max 5MB</p>
                          </div>
                          <div>
                            <label className="text-sm font-medium mb-2 block">
                              Cover Letter (Optional)
                            </label>
                            <Textarea
                              value={coverLetter}
                              onChange={(e) => setCoverLetter(e.target.value)}
                              placeholder="Tell the employer why you're a great fit for this role..."
                              rows={5}
                            />
                          </div>
                          <Button 
                            onClick={handleApply} 
                            disabled={applying || uploadingResume}
                            className="w-full"
                          >
                            {applying ? (uploadingResume ? "Uploading resume..." : "Submitting...") : "Submit Application"}
                          </Button>
                        </>
                      )}
                    </div>
                  </DialogContent>
                </Dialog>
              )}
            </div>

            <div className="flex flex-wrap gap-4 text-muted-foreground mb-6">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5" />
                <span>{job.location}</span>
              </div>
              <div className="flex items-center gap-2">
                <Building className="w-5 h-5" />
                <span className="capitalize">{job.job_type}</span>
              </div>
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5" />
                <span>{formatSalary(job.salary_min, job.salary_max)}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                <span>Posted {formatDistanceToNow(new Date(job.created_at), { addSuffix: true })}</span>
              </div>
            </div>

            <Badge variant="secondary" className="mb-6">
              {job.category}
            </Badge>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-card rounded-xl border border-border p-6">
                <h2 className="font-display text-xl font-semibold text-foreground mb-4">
                  Job Description
                </h2>
                <div className="prose prose-slate max-w-none">
                  <p className="text-muted-foreground whitespace-pre-wrap">
                    {job.description}
                  </p>
                </div>
              </div>

              {job.requirements && job.requirements.length > 0 && (
                <div className="bg-card rounded-xl border border-border p-6">
                  <h2 className="font-display text-xl font-semibold text-foreground mb-4">
                    Requirements
                  </h2>
                  <ul className="space-y-2">
                    {job.requirements.map((req, index) => (
                      <li key={index} className="flex items-start gap-2 text-muted-foreground">
                        <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="space-y-6">
              {job.benefits && job.benefits.length > 0 && (
                <div className="bg-card rounded-xl border border-border p-6">
                  <h2 className="font-display text-xl font-semibold text-foreground mb-4">
                    Benefits
                  </h2>
                  <ul className="space-y-2">
                    {job.benefits.map((benefit, index) => (
                      <li key={index} className="flex items-start gap-2 text-muted-foreground">
                        <CheckCircle className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default JobDetails;
