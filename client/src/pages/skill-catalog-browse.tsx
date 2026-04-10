import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Search, Plus, Star, BookOpen } from "lucide-react";

interface SkillCatalogEntry {
  id: number;
  name: string;
  domain: string;
  category: string;
  description: string | null;
  isPopular: boolean;
  levelGuide: Record<string, string> | null;
}

export default function SkillCatalogBrowse() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterDomain, setFilterDomain] = useState<string>("all");
  const [showPopularOnly, setShowPopularOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const { data: skills = [], isLoading } = useQuery<SkillCatalogEntry[]>({
    queryKey: ["/api/skills-core/catalog"],
  });

  const { data: domains = [] } = useQuery<string[]>({
    queryKey: ["/api/skills-core/catalog-domains"],
  });

  const addMutation = useMutation({
    mutationFn: (skillId: number) =>
      apiRequest("/api/skills-core/profile/add-skill", { method: "POST", body: JSON.stringify({ skillId }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/skills-core/profile"] });
      toast({ title: "Skill added to your profile" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const filtered = skills.filter((s) => {
    const matchesSearch = !searchTerm || s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDomain = filterDomain === "all" || s.domain === filterDomain;
    const matchesPopular = !showPopularOnly || s.isPopular;
    return matchesSearch && matchesDomain && matchesPopular;
  });

  // Group by domain
  const grouped = filtered.reduce((acc, s) => {
    (acc[s.domain] = acc[s.domain] || []).push(s);
    return acc;
  }, {} as Record<string, SkillCatalogEntry[]>);

  return (
    <ModernDashboardLayout>
      <div className="space-y-4">
        {/* Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search skills..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={filterDomain} onValueChange={setFilterDomain}>
            <SelectTrigger className="w-40"><SelectValue placeholder="All domains" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Domains</SelectItem>
              {domains.map((d) => (
                <SelectItem key={d} value={d}>{d}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant={showPopularOnly ? "default" : "outline"}
            size="sm"
            onClick={() => setShowPopularOnly(!showPopularOnly)}
          >
            <Star className={`h-4 w-4 mr-1 ${showPopularOnly ? "fill-white" : ""}`} />
            Popular
          </Button>
          <span className="text-sm text-gray-500">{filtered.length} skills</span>
        </div>

        {isLoading ? (
          <div className="flex justify-center p-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
        ) : (
          Object.entries(grouped)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([domain, domainSkills]) => (
              <div key={domain}>
                <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <BookOpen className="h-4 w-4" /> {domain}
                  <Badge variant="secondary" className="text-xs">{domainSkills.length}</Badge>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 mb-6">
                  {domainSkills.map((skill) => (
                    <Card key={skill.id} className="hover:shadow-sm transition-shadow">
                      <CardContent className="p-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-1">
                              <span className="font-medium text-sm">{skill.name}</span>
                              {skill.isPopular && <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />}
                            </div>
                            <Badge variant="secondary" className="text-xs mt-0.5">{skill.category}</Badge>
                            {skill.description && expandedId === skill.id && (
                              <p className="text-xs text-gray-600 mt-1">{skill.description}</p>
                            )}
                            {skill.description && (
                              <button
                                onClick={() => setExpandedId(expandedId === skill.id ? null : skill.id)}
                                className="text-xs text-blue-500 hover:underline mt-0.5"
                              >
                                {expandedId === skill.id ? "Less" : "More"}
                              </button>
                            )}
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            className="ml-2 shrink-0"
                            onClick={() => addMutation.mutate(skill.id)}
                            disabled={addMutation.isPending}
                          >
                            <Plus className="h-3.5 w-3.5 mr-1" /> Add
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))
        )}

        {filtered.length === 0 && !isLoading && (
          <p className="text-center text-gray-500 py-8">No skills match your filters</p>
        )}
      </div>
    </ModernDashboardLayout>
  );
}
