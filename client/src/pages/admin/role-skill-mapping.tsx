import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Trash2, Save, Target } from "lucide-react";
import { Slider } from "@/components/ui/slider";

interface RoleSummary {
  roleName: string;
  skillCount: number;
}

interface RoleSkillDetail {
  requirement: {
    id: number;
    roleName: string;
    skillId: number;
    requiredLevel: number;
    priority: string;
  };
  skill: {
    id: number;
    name: string;
    domain: string;
    category: string;
  };
}

interface SkillCatalogEntry {
  id: number;
  name: string;
  domain: string;
  category: string;
}

export default function RoleSkillMapping() {
  const { toast } = useToast();
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [newRoleName, setNewRoleName] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedSkillId, setSelectedSkillId] = useState<number | null>(null);
  const [selectedLevel, setSelectedLevel] = useState(3);
  const [selectedPriority, setSelectedPriority] = useState("important");

  const { data: roles = [], isLoading } = useQuery<RoleSummary[]>({
    queryKey: ["/api/skills-core/roles"],
  });

  const { data: roleDetails = [] } = useQuery<RoleSkillDetail[]>({
    queryKey: [`/api/skills-core/roles/${selectedRole}`],
    enabled: !!selectedRole,
  });

  const { data: catalog = [] } = useQuery<SkillCatalogEntry[]>({
    queryKey: ["/api/skills-core/catalog"],
  });

  const saveMutation = useMutation({
    mutationFn: (data: { roleName: string; skills: any[] }) =>
      apiRequest("/api/skills-core/roles", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/skills-core/roles"] });
      if (selectedRole) queryClient.invalidateQueries({ queryKey: [`/api/skills-core/roles/${selectedRole}`] });
      toast({ title: "Role skills saved" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (roleName: string) =>
      apiRequest(`/api/skills-core/roles/${roleName}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/skills-core/roles"] });
      setSelectedRole(null);
      toast({ title: "Role deleted" });
    },
  });

  function addSkillToRole() {
    if (!selectedRole || !selectedSkillId) return;

    const existingSkills = roleDetails.map((d) => ({
      skillId: d.requirement.skillId,
      requiredLevel: d.requirement.requiredLevel,
      priority: d.requirement.priority,
    }));

    // Add new skill
    existingSkills.push({ skillId: selectedSkillId, requiredLevel: selectedLevel, priority: selectedPriority });

    saveMutation.mutate({ roleName: selectedRole, skills: existingSkills });
    setDialogOpen(false);
    setSelectedSkillId(null);
  }

  function removeSkillFromRole(skillId: number) {
    if (!selectedRole) return;

    const updatedSkills = roleDetails
      .filter((d) => d.requirement.skillId !== skillId)
      .map((d) => ({
        skillId: d.requirement.skillId,
        requiredLevel: d.requirement.requiredLevel,
        priority: d.requirement.priority,
      }));

    saveMutation.mutate({ roleName: selectedRole, skills: updatedSkills });
  }

  function createNewRole() {
    if (!newRoleName.trim()) return;
    setSelectedRole(newRoleName.trim());
    setNewRoleName("");
  }

  // Skills not yet assigned to this role
  const availableSkills = catalog.filter(
    (s) => !roleDetails.some((d) => d.requirement.skillId === s.id),
  );

  return (
    <ModernDashboardLayout>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Roles list */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Target className="h-5 w-5" /> Roles
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex gap-2 mb-3">
              <Input
                placeholder="New role name..."
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && createNewRole()}
              />
              <Button size="sm" onClick={createNewRole} disabled={!newRoleName.trim()}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin mx-auto" />
            ) : (
              roles.map((role) => (
                <button
                  key={role.roleName}
                  onClick={() => setSelectedRole(role.roleName)}
                  className={`w-full text-left p-2 rounded-lg text-sm flex justify-between items-center ${
                    selectedRole === role.roleName ? "bg-blue-50 border border-blue-200" : "hover:bg-gray-50 border border-transparent"
                  }`}
                >
                  <span className="font-medium">{role.roleName}</span>
                  <Badge variant="secondary">{role.skillCount} skills</Badge>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        {/* Role details */}
        <div className="lg:col-span-2">
          {selectedRole ? (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">{selectedRole}</CardTitle>
                <div className="flex gap-2">
                  <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Skill</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add Skill to {selectedRole}</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label>Skill</Label>
                          <Select onValueChange={(v) => setSelectedSkillId(parseInt(v))}>
                            <SelectTrigger><SelectValue placeholder="Select skill" /></SelectTrigger>
                            <SelectContent>
                              {availableSkills.map((s) => (
                                <SelectItem key={s.id} value={s.id.toString()}>
                                  {s.name} ({s.domain})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Required Level: {selectedLevel}</Label>
                          <Slider
                            value={[selectedLevel]}
                            onValueChange={([v]) => setSelectedLevel(v)}
                            min={1}
                            max={5}
                            step={0.5}
                            className="mt-2"
                          />
                          <div className="flex justify-between text-xs text-gray-400 mt-1">
                            <span>Beginner</span><span>Expert</span>
                          </div>
                        </div>
                        <div>
                          <Label>Priority</Label>
                          <Select value={selectedPriority} onValueChange={setSelectedPriority}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="critical">Critical</SelectItem>
                              <SelectItem value="important">Important</SelectItem>
                              <SelectItem value="nice_to_have">Nice to Have</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <Button onClick={addSkillToRole} disabled={!selectedSkillId} className="w-full">
                          <Save className="h-4 w-4 mr-1" /> Add Skill
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                  <Button size="sm" variant="destructive" onClick={() => deleteMutation.mutate(selectedRole)}>
                    <Trash2 className="h-4 w-4 mr-1" /> Delete Role
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {roleDetails.length === 0 ? (
                  <p className="text-gray-500 text-center py-6">No skills assigned yet. Add skills to define this role's requirements.</p>
                ) : (
                  <div className="space-y-2">
                    {roleDetails.map((d) => (
                      <div key={d.requirement.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium text-sm">{d.skill.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Badge variant="outline" className="text-xs">{d.skill.domain}</Badge>
                            <span className="text-xs text-gray-500">Level: {d.requirement.requiredLevel}/5</span>
                            <Badge
                              className={`text-xs ${
                                d.requirement.priority === "critical"
                                  ? "bg-red-100 text-red-700"
                                  : d.requirement.priority === "important"
                                    ? "bg-orange-100 text-orange-700"
                                    : "bg-gray-100 text-gray-600"
                              }`}
                              variant="secondary"
                            >
                              {d.requirement.priority}
                            </Badge>
                          </div>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => removeSkillFromRole(d.requirement.skillId)}>
                          <Trash2 className="h-3.5 w-3.5 text-red-400" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-8 text-center text-gray-500">
                Select a role from the left to manage its skill requirements, or create a new role.
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </ModernDashboardLayout>
  );
}
