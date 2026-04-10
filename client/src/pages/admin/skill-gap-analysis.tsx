import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, AlertTriangle, TrendingUp, Users, BarChart3 } from "lucide-react";
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from "recharts";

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

const QUADRANT_COLORS: Record<string, string> = {
  critical: "#ef4444",
  training_needed: "#f97316",
  hiring_needed: "#eab308",
  strong: "#22c55e",
};

const QUADRANT_LABELS: Record<string, string> = {
  critical: "Critical Gap",
  training_needed: "Training Needed",
  hiring_needed: "Hiring Needed",
  strong: "Strong",
};

export default function SkillGapAnalysis() {
  const [filterQuadrant, setFilterQuadrant] = useState<string>("all");
  const [filterDomain, setFilterDomain] = useState<string>("all");

  const { data: analysis = [], isLoading } = useQuery<GapAnalysisEntry[]>({
    queryKey: ["/api/skills-core/org/gap-analysis"],
  });

  const filtered = analysis.filter((a) => {
    const matchesQuadrant = filterQuadrant === "all" || a.quadrant === filterQuadrant;
    const matchesDomain = filterDomain === "all" || a.domain === filterDomain;
    return matchesQuadrant && matchesDomain;
  });

  const domains = Array.from(new Set(analysis.map((a) => a.domain))).sort();

  const quadrantCounts = analysis.reduce(
    (acc, a) => {
      acc[a.quadrant] = (acc[a.quadrant] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  return (
    <ModernDashboardLayout>
      {isLoading ? (
        <div className="flex justify-center p-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
      ) : (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 bg-red-100 rounded-lg"><AlertTriangle className="h-5 w-5 text-red-600" /></div>
                <div>
                  <p className="text-2xl font-bold">{quadrantCounts.critical || 0}</p>
                  <p className="text-xs text-gray-500">Critical Gaps</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 bg-orange-100 rounded-lg"><TrendingUp className="h-5 w-5 text-orange-600" /></div>
                <div>
                  <p className="text-2xl font-bold">{quadrantCounts.training_needed || 0}</p>
                  <p className="text-xs text-gray-500">Training Needed</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 bg-yellow-100 rounded-lg"><Users className="h-5 w-5 text-yellow-600" /></div>
                <div>
                  <p className="text-2xl font-bold">{quadrantCounts.hiring_needed || 0}</p>
                  <p className="text-xs text-gray-500">Hiring Needed</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg"><BarChart3 className="h-5 w-5 text-green-600" /></div>
                <div>
                  <p className="text-2xl font-bold">{quadrantCounts.strong || 0}</p>
                  <p className="text-xs text-gray-500">Strong</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Priority Matrix Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Priority Matrix</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <ScatterChart margin={{ top: 20, right: 20, bottom: 40, left: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="coverage"
                    name="Coverage %"
                    domain={[0, 100]}
                    label={{ value: "Coverage %", position: "bottom", offset: 20 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="avgProficiency"
                    name="Avg Proficiency"
                    domain={[0, 5]}
                    label={{ value: "Avg Proficiency", angle: -90, position: "insideLeft", offset: -20 }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as GapAnalysisEntry;
                      return (
                        <div className="bg-white shadow-lg border rounded p-2 text-xs">
                          <p className="font-semibold">{d.skillName}</p>
                          <p>Coverage: {d.coverage}%</p>
                          <p>Avg Proficiency: {d.avgProficiency}</p>
                          <p>Employees: {d.employeeCount}</p>
                          <Badge className="mt-1" style={{ backgroundColor: QUADRANT_COLORS[d.quadrant] }}>
                            {QUADRANT_LABELS[d.quadrant]}
                          </Badge>
                        </div>
                      );
                    }}
                  />
                  <Scatter data={filtered}>
                    {filtered.map((entry, idx) => (
                      <Cell key={idx} fill={QUADRANT_COLORS[entry.quadrant] || "#888"} />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Filters & Table */}
          <div className="flex gap-3">
            <Select value={filterQuadrant} onValueChange={setFilterQuadrant}>
              <SelectTrigger className="w-48"><SelectValue placeholder="All quadrants" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Quadrants</SelectItem>
                <SelectItem value="critical">Critical Gap</SelectItem>
                <SelectItem value="training_needed">Training Needed</SelectItem>
                <SelectItem value="hiring_needed">Hiring Needed</SelectItem>
                <SelectItem value="strong">Strong</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterDomain} onValueChange={setFilterDomain}>
              <SelectTrigger className="w-48"><SelectValue placeholder="All domains" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Domains</SelectItem>
                {domains.map((d) => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Card>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="p-3 text-left font-medium">Skill</th>
                    <th className="p-3 text-left font-medium">Domain</th>
                    <th className="p-3 text-center font-medium">Coverage</th>
                    <th className="p-3 text-center font-medium">Avg Proficiency</th>
                    <th className="p-3 text-center font-medium">Employees</th>
                    <th className="p-3 text-center font-medium">Quadrant</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((a) => (
                    <tr key={a.skillId} className="border-b hover:bg-gray-50">
                      <td className="p-3 font-medium">{a.skillName}</td>
                      <td className="p-3">
                        <Badge variant="outline">{a.domain}</Badge>
                      </td>
                      <td className="p-3 text-center">{a.coverage}%</td>
                      <td className="p-3 text-center">{a.avgProficiency}</td>
                      <td className="p-3 text-center">{a.employeeCount}</td>
                      <td className="p-3 text-center">
                        <Badge style={{ backgroundColor: QUADRANT_COLORS[a.quadrant], color: "white" }}>
                          {QUADRANT_LABELS[a.quadrant]}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}
    </ModernDashboardLayout>
  );
}
