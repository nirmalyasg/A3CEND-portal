import { useQuery } from "@tanstack/react-query";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Users } from "lucide-react";

interface GapAnalysisEntry {
  skillId: number;
  skillName: string;
  domain: string;
  category: string;
  coverage: number;
  avgProficiency: number;
  employeeCount: number;
  quadrant: string;
}

export default function TeamSkills() {
  const { data: analysis = [], isLoading } = useQuery<GapAnalysisEntry[]>({
    queryKey: ["/api/skills-core/org/gap-analysis"],
  });

  // Strongest skills (strong quadrant sorted by proficiency)
  const strongest = analysis
    .filter((a) => a.quadrant === "strong")
    .sort((a, b) => b.avgProficiency - a.avgProficiency)
    .slice(0, 5);

  // Biggest gaps (critical quadrant sorted by coverage ascending)
  const biggestGaps = analysis
    .filter((a) => a.quadrant === "critical")
    .sort((a, b) => a.coverage - b.coverage)
    .slice(0, 5);

  return (
    <ModernDashboardLayout>
      {isLoading ? (
        <div className="flex justify-center p-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Strongest Skills */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="h-5 w-5 text-green-600" /> Strongest Skills
                </CardTitle>
              </CardHeader>
              <CardContent>
                {strongest.length === 0 ? (
                  <p className="text-gray-500 text-sm text-center py-4">No data yet</p>
                ) : (
                  <div className="space-y-3">
                    {strongest.map((s) => (
                      <div key={s.skillId} className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm">{s.skillName}</p>
                          <p className="text-xs text-gray-500">{s.domain} / {s.category}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-green-600">{s.avgProficiency.toFixed(1)}/5</p>
                          <p className="text-xs text-gray-500">{s.coverage}% coverage</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Biggest Gaps */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="h-5 w-5 text-red-600" /> Biggest Gaps
                </CardTitle>
              </CardHeader>
              <CardContent>
                {biggestGaps.length === 0 ? (
                  <p className="text-gray-500 text-sm text-center py-4">No critical gaps</p>
                ) : (
                  <div className="space-y-3">
                    {biggestGaps.map((s) => (
                      <div key={s.skillId} className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm">{s.skillName}</p>
                          <p className="text-xs text-gray-500">{s.domain} / {s.category}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-red-600">{s.avgProficiency.toFixed(1)}/5</p>
                          <p className="text-xs text-gray-500">{s.coverage}% coverage</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Full Table */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">All Skills Overview</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="p-3 text-left font-medium">Skill</th>
                    <th className="p-3 text-left font-medium">Domain</th>
                    <th className="p-3 text-center font-medium">Employees</th>
                    <th className="p-3 text-center font-medium">Coverage</th>
                    <th className="p-3 text-center font-medium">Avg Proficiency</th>
                    <th className="p-3 text-center font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis
                    .sort((a, b) => {
                      const order = { critical: 0, training_needed: 1, hiring_needed: 2, strong: 3 };
                      return (order[a.quadrant as keyof typeof order] ?? 4) - (order[b.quadrant as keyof typeof order] ?? 4);
                    })
                    .map((a) => (
                      <tr key={a.skillId} className="border-b hover:bg-gray-50">
                        <td className="p-3 font-medium">{a.skillName}</td>
                        <td className="p-3 text-gray-600">{a.domain}</td>
                        <td className="p-3 text-center">{a.employeeCount}</td>
                        <td className="p-3 text-center">{a.coverage}%</td>
                        <td className="p-3 text-center">{a.avgProficiency.toFixed(1)}</td>
                        <td className="p-3 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                            a.quadrant === "critical" ? "bg-red-100 text-red-700" :
                            a.quadrant === "training_needed" ? "bg-orange-100 text-orange-700" :
                            a.quadrant === "hiring_needed" ? "bg-yellow-100 text-yellow-700" :
                            "bg-green-100 text-green-700"
                          }`}>
                            {a.quadrant === "training_needed" ? "Training" :
                             a.quadrant === "hiring_needed" ? "Hiring" :
                             a.quadrant === "critical" ? "Critical" : "Strong"}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
              {analysis.length === 0 && (
                <p className="text-center text-gray-500 py-8">No skill data available yet</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </ModernDashboardLayout>
  );
}
