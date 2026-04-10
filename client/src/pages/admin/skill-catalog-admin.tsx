import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Pencil, Trash2, Check, X, Search, BookOpen } from "lucide-react";

const DOMAINS = ["Technical", "Sales", "Leadership", "Communication", "Domain", "Compliance", "General"];

interface SkillCatalogEntry {
  id: number;
  name: string;
  domain: string;
  category: string;
  subcategory: string | null;
  description: string | null;
  levelGuide: Record<string, string> | null;
  suggestedForRoles: string[] | null;
  source: string;
  isPopular: boolean;
  isActive: boolean;
}

interface SkillRequestEntry {
  request: {
    id: number;
    userId: number;
    requestedSkillName: string;
    suggestedCategory: string | null;
    justification: string | null;
    status: string;
    createdAt: string;
  };
  user: { id: number; displayName: string | null; email: string } | null;
}

export default function SkillCatalogAdmin() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterDomain, setFilterDomain] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<SkillCatalogEntry | null>(null);

  // Form state
  const [formName, setFormName] = useState("");
  const [formDomain, setFormDomain] = useState("General");
  const [formCategory, setFormCategory] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formIsPopular, setFormIsPopular] = useState(false);

  const { data: skills = [], isLoading } = useQuery<SkillCatalogEntry[]>({
    queryKey: ["/api/skills-core/catalog"],
  });

  const { data: requests = [] } = useQuery<SkillRequestEntry[]>({
    queryKey: ["/api/skills-core/requests"],
  });

  const createMutation = useMutation({
    mutationFn: (data: any) =>
      apiRequest("/api/skills-core/catalog", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/skills-core/catalog"] });
      toast({ title: "Skill created successfully" });
      setDialogOpen(false);
      resetForm();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      apiRequest(`/api/skills-core/catalog/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/skills-core/catalog"] });
      toast({ title: "Skill updated" });
      setDialogOpen(false);
      resetForm();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) =>
      apiRequest(`/api/skills-core/catalog/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/skills-core/catalog"] });
      toast({ title: "Skill deactivated" });
    },
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiRequest(`/api/skills-core/requests/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/skills-core/requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/skills-core/catalog"] });
      toast({ title: "Request reviewed" });
    },
  });

  function resetForm() {
    setFormName("");
    setFormDomain("General");
    setFormCategory("");
    setFormDescription("");
    setFormIsPopular(false);
    setEditingSkill(null);
  }

  function openEdit(skill: SkillCatalogEntry) {
    setEditingSkill(skill);
    setFormName(skill.name);
    setFormDomain(skill.domain);
    setFormCategory(skill.category);
    setFormDescription(skill.description || "");
    setFormIsPopular(skill.isPopular);
    setDialogOpen(true);
  }

  function handleSubmit() {
    const data = {
      name: formName,
      domain: formDomain,
      category: formCategory,
      description: formDescription || null,
      isPopular: formIsPopular,
    };

    if (editingSkill) {
      updateMutation.mutate({ id: editingSkill.id, data });
    } else {
      createMutation.mutate(data);
    }
  }

  const filteredSkills = skills.filter((s) => {
    const matchesSearch = !searchTerm || s.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDomain = filterDomain === "all" || s.domain === filterDomain;
    return matchesSearch && matchesDomain;
  });

  const pendingRequests = requests.filter((r) => r.request.status === "pending");

  return (
    <ModernDashboardLayout>
      <Tabs defaultValue="catalog" className="space-y-4">
        <TabsList>
          <TabsTrigger value="catalog">
            <BookOpen className="h-4 w-4 mr-1" /> Catalog ({skills.length})
          </TabsTrigger>
          <TabsTrigger value="requests">
            Requests {pendingRequests.length > 0 && <Badge variant="destructive" className="ml-1">{pendingRequests.length}</Badge>}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="catalog" className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search skills..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterDomain} onValueChange={setFilterDomain}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="All domains" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Domains</SelectItem>
                {DOMAINS.map((d) => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
              <DialogTrigger asChild>
                <Button><Plus className="h-4 w-4 mr-1" /> Add Skill</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingSkill ? "Edit Skill" : "Add New Skill"}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Name *</Label>
                    <Input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Skill name" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Domain *</Label>
                      <Select value={formDomain} onValueChange={setFormDomain}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {DOMAINS.map((d) => (
                            <SelectItem key={d} value={d}>{d}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Category *</Label>
                      <Input value={formCategory} onChange={(e) => setFormCategory(e.target.value)} placeholder="Category" />
                    </div>
                  </div>
                  <div>
                    <Label>Description</Label>
                    <Textarea value={formDescription} onChange={(e) => setFormDescription(e.target.value)} placeholder="Optional description" />
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="isPopular" checked={formIsPopular} onChange={(e) => setFormIsPopular(e.target.checked)} />
                    <Label htmlFor="isPopular">Mark as popular</Label>
                  </div>
                  <Button onClick={handleSubmit} disabled={!formName || !formCategory} className="w-full">
                    {editingSkill ? "Update Skill" : "Create Skill"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {isLoading ? (
            <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : (
            <div className="grid gap-2">
              {filteredSkills.map((skill) => (
                <Card key={skill.id} className="hover:bg-gray-50">
                  <CardContent className="p-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div>
                        <span className="font-medium text-sm">{skill.name}</span>
                        {skill.isPopular && <Badge variant="secondary" className="ml-2 text-xs">Popular</Badge>}
                        <div className="flex gap-1 mt-0.5">
                          <Badge variant="outline" className="text-xs">{skill.domain}</Badge>
                          <Badge variant="secondary" className="text-xs">{skill.category}</Badge>
                          <Badge variant="outline" className="text-xs">{skill.source}</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(skill)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => deleteMutation.mutate(skill.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {filteredSkills.length === 0 && (
                <p className="text-center text-gray-500 py-8">No skills found</p>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="requests" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Skill Requests</CardTitle>
            </CardHeader>
            <CardContent>
              {requests.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No skill requests</p>
              ) : (
                <div className="space-y-3">
                  {requests.map((r) => (
                    <div key={r.request.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium text-sm">{r.request.requestedSkillName}</p>
                        <p className="text-xs text-gray-500">
                          Requested by {r.user?.displayName || r.user?.email || "Unknown"} on{" "}
                          {new Date(r.request.createdAt).toLocaleDateString()}
                        </p>
                        {r.request.suggestedCategory && (
                          <p className="text-xs text-gray-500">Category: {r.request.suggestedCategory}</p>
                        )}
                        {r.request.justification && (
                          <p className="text-xs text-gray-600 mt-1">{r.request.justification}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {r.request.status === "pending" ? (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-green-600"
                              onClick={() => reviewMutation.mutate({ id: r.request.id, status: "approved" })}
                            >
                              <Check className="h-3.5 w-3.5 mr-1" /> Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600"
                              onClick={() => reviewMutation.mutate({ id: r.request.id, status: "rejected" })}
                            >
                              <X className="h-3.5 w-3.5 mr-1" /> Reject
                            </Button>
                          </>
                        ) : (
                          <Badge variant={r.request.status === "approved" ? "default" : "destructive"}>
                            {r.request.status}
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </ModernDashboardLayout>
  );
}
