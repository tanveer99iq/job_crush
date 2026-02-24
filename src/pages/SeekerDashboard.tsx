import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, Briefcase, Clock, User, Loader2, ExternalLink, Upload, Trash2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Application {
  id: string;
  status: string;
  created_at: string;
  job: {
    id: string;
    title: string;
    company_name: string;
    location: string;
  };
}

interface Profile {
  full_name: string | null;
  email: string | null;
  phone: string | null;
  bio: string | null;
  skills: string[] | null;
  experience: string | null;
  location: string | null;
  resume_url: string | null;
}

const SeekerDashboard = () => {
  const { user, role, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [applications, setApplications] = useState<Application[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);

  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    bio: "",
    skills: "",
    experience: "",
    location: "",
  });

  useEffect(() => {
    if (!authLoading && (!user || role !== "job_seeker")) {
      navigate("/auth");
    }
  }, [user, role, authLoading, navigate]);

  useEffect(() => {
    if (user && role === "job_seeker") {
      fetchApplications();
      fetchProfile();
    }
  }, [user, role]);

  const fetchApplications = async () => {
    const { data } = await supabase
      .from("applications")
      .select(`
        id,
        status,
        created_at,
        job:jobs(id, title, company_name, location)
      `)
      .eq("applicant_id", user?.id)
      .order("created_at", { ascending: false });

    if (data) {
      setApplications(data as unknown as Application[]);
    }
    setLoading(false);
  };

  const fetchProfile = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user?.id)
      .maybeSingle();

    if (data) {
      setProfile(data);
      setFormData({
        full_name: data.full_name || "",
        phone: data.phone || "",
        bio: data.bio || "",
        skills: data.skills?.join(", ") || "",
        experience: data.experience || "",
        location: data.location || "",
      });
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: formData.full_name || null,
        phone: formData.phone || null,
        bio: formData.bio || null,
        skills: formData.skills ? formData.skills.split(",").map((s) => s.trim()).filter(Boolean) : null,
        experience: formData.experience || null,
        location: formData.location || null,
      })
      .eq("user_id", user?.id);

    if (error) {
      toast({
        title: "Failed to save",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Profile updated",
        description: "Your profile has been saved.",
      });
      fetchProfile();
    }

    setSaving(false);
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Validate file type
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please upload a PDF or Word document.",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload a file smaller than 5MB.",
        variant: "destructive",
      });
      return;
    }

    setUploadingResume(true);

    const fileExt = file.name.split('.').pop();
    const fileName = `${user.id}/resume-${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('resumes')
      .upload(fileName, file, { upsert: true });

    if (uploadError) {
      toast({
        title: "Upload failed",
        description: uploadError.message,
        variant: "destructive",
      });
      setUploadingResume(false);
      return;
    }

    const { data: urlData } = supabase.storage
      .from('resumes')
      .getPublicUrl(fileName);

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ resume_url: urlData.publicUrl })
      .eq('user_id', user.id);

    if (updateError) {
      toast({
        title: "Failed to save resume",
        description: updateError.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Resume uploaded",
        description: "Your resume has been saved to your profile.",
      });
      fetchProfile();
    }

    setUploadingResume(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveResume = async () => {
    if (!user || !profile?.resume_url) return;

    const { error } = await supabase
      .from('profiles')
      .update({ resume_url: null })
      .eq('user_id', user.id);

    if (!error) {
      toast({ title: "Resume removed" });
      fetchProfile();
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      case "reviewed":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      case "shortlisted":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "rejected":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "hired":
        return "bg-primary/20 text-primary";
      default:
        return "bg-secondary text-secondary-foreground";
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
          <div className="mb-8">
            <h1 className="font-display text-3xl font-bold text-foreground mb-2">
              My Dashboard
            </h1>
            <p className="text-muted-foreground">
              Track your applications and manage your profile
            </p>
          </div>

          <Tabs defaultValue="applications">
            <TabsList className="mb-6">
              <TabsTrigger value="applications" className="gap-2">
                <Briefcase className="w-4 h-4" />
                Applications ({applications.length})
              </TabsTrigger>
              <TabsTrigger value="profile" className="gap-2">
                <User className="w-4 h-4" />
                My Profile
              </TabsTrigger>
            </TabsList>

            <TabsContent value="applications">
              {applications.length === 0 ? (
                <div className="text-center py-16 bg-card rounded-xl border border-border">
                  <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-4">No applications yet</p>
                  <Button asChild>
                    <Link to="/jobs">Browse Jobs</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="bg-card rounded-xl border border-border p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div>
                        <h3 className="font-semibold text-lg text-foreground">
                          {app.job?.title}
                        </h3>
                        <p className="text-muted-foreground">
                          {app.job?.company_name} • {app.job?.location}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge className={getStatusColor(app.status)}>
                            {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                          </Badge>
                          <span className="text-sm text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDistanceToNow(new Date(app.created_at), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                      <Button variant="outline" size="sm" asChild>
                        <Link to={`/jobs/${app.job?.id}`} className="gap-2">
                          <ExternalLink className="w-4 h-4" />
                          View Job
                        </Link>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="profile">
              <div className="bg-card rounded-xl border border-border p-6">
                <h2 className="font-display text-xl font-semibold text-foreground mb-6">
                  Edit Profile
                </h2>
                
                <div className="space-y-6 max-w-2xl">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="full_name">Full Name</Label>
                      <Input
                        id="full_name"
                        value={formData.full_name}
                        onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                        placeholder="Your full name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input
                        id="phone"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+1 (555) 123-4567"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      placeholder="City, Country"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bio">About Me</Label>
                    <Textarea
                      id="bio"
                      value={formData.bio}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                      placeholder="Tell employers about yourself..."
                      rows={4}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="skills">Skills (comma separated)</Label>
                    <Input
                      id="skills"
                      value={formData.skills}
                      onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                      placeholder="React, TypeScript, Node.js, Python"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="experience">Experience</Label>
                    <Textarea
                      id="experience"
                      value={formData.experience}
                      onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                      placeholder="Describe your work experience..."
                      rows={4}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Resume</Label>
                    <div className="flex items-center gap-4">
                      {profile?.resume_url ? (
                        <div className="flex items-center gap-2 flex-wrap">
                          <Button variant="outline" size="sm" asChild>
                            <a href={profile.resume_url} target="_blank" rel="noopener noreferrer" className="gap-2">
                              <FileText className="w-4 h-4" />
                              View Resume
                            </a>
                          </Button>
                          <Button variant="ghost" size="sm" onClick={handleRemoveResume} className="text-destructive hover:text-destructive">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">No resume uploaded</p>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadingResume}
                        className="gap-2"
                      >
                        <Upload className="w-4 h-4" />
                        {uploadingResume ? "Uploading..." : profile?.resume_url ? "Replace" : "Upload"}
                      </Button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={handleResumeUpload}
                        className="hidden"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Accepted formats: PDF, DOC, DOCX. Max size: 5MB
                    </p>
                  </div>

                  <Button onClick={handleSaveProfile} disabled={saving}>
                    {saving ? "Saving..." : "Save Profile"}
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
};

export default SeekerDashboard;
