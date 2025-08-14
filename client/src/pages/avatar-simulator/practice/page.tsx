import React, { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import img from "/images/scenarios/default-scenario.png";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
// Updated image fetching logic using direct naming
const getScenarioImage = (scenarioName: string): string => {
  const imageMap: { [key: string]: string } = {
    "Addressing Team Concerns":
      "/images/scenarios/addressing-team-concerns.png",
    "Addressing a Denied Salary or Promotion Request":
      "/images/scenarios/addressing-denied-salary.png",
    "Addressing a Peer Who Frequently Misses Team Deadlines":
      "/images/scenarios/missing-team-deadlines.png",
    "Asking for Support or Backup During a Busy Period":
      "/images/scenarios/teammate-collaboration.png",
    "Collaborating on a Cross-Functional Project with Tight Deadlines":
      "/images/scenarios/cross-functional-project.png",
    "Asking for Accommodations":
      "/images/scenarios/workplace-accommodations.png",
    "Clarifying Leave Policies or Compensation Structures":
      "/images/scenarios/leave-policies.png",
    "Clarifying Miscommunication in a One-on-One Meeting":
      "/images/scenarios/one-on-one-meeting.png",
    "Asking for Support During a Busy Period":
      "/images/scenarios/workplace-support.png",
  };

  return imageMap[scenarioName] || "/images/scenarios/default-scenario.png";
};

export default function PracticePage() {
  const [skills, setSkills] = useState<Record<string, any>[]>([]);
  const [scenarios, setScenarios] = useState<Record<string, any>[]>([]);
  const [filteredScenarios, setFilteredScenarios] = useState<
    Record<string, any>[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchSkill, setSearchSkill] = useState("");
  const [searchParams] = useSearchParams();
  const skillFilter = searchParams.get("skill");

  useEffect(() => {
    let mounted = true;
    let controller = new AbortController();

    const fetchData = async () => {
      try {
        setIsLoading(true);
        const [scenariosResponse, skillsResponse] = await Promise.all([
          fetch(
            `/api/avatar/get-scenarios${skillFilter ? `?skillId=${skillFilter}` : ""}`,
            {
              signal: controller.signal,
            },
          ),
          fetch("/api/avatar/get-skills", {
            signal: controller.signal,
          }),
        ]);

        const [scenariosData, skillsData] = await Promise.all([
          scenariosResponse.json(),
          skillsResponse.json(),
        ]);

        if (!mounted) return;

        if (scenariosData.success) {
          const normalizedScenarios = scenariosData.scenarios.map((s) => ({
            id: s.id,
            skillId: s.skill_id || s.skillId,
            name: s.name,
            description: s.description || "",
            context: s.context || "",
            instructions: s.instructions || "",
            difficulty: s.difficulty || "STANDARD",
            knowledgeId: s.knowledge_id || s.knowledgeId || "",
            image: s.image || "/demo.png",
          }));
          setScenarios(normalizedScenarios);
          setFilteredScenarios(normalizedScenarios);
        }

        if (skillsData.success && skillsData.skills) {
          setSkills(skillsData.skills);
        }
      } catch (error) {
        console.error("Error loading data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
    return () => {
      mounted = false;
    };
  }, [skillFilter]);

  const currentSkill = skills.find((skill) => skill.id === skillFilter);
  return (
    <ModernDashboardLayout>
      {isLoading ? (
        <div className="flex justify-center items-center h-screen">
          <LoadingSpinner />
        </div>
      ) : (
        <div className="min-h-screen bg-gray-50">
          <div className="container mx-auto px-4 py-8">
            <div className="flex items-center gap-4 mb-6">
              <Link
                to="/avatar/dashboard"
                className="text-gray-500 hover:text-gray-700"
              >
                ← Back
              </Link>
              <h1 className="text-2xl font-bold">
                {skillFilter && currentSkill
                  ? `${currentSkill.name} Scenarios`
                  : "All Practice Scenarios"}
              </h1>
            </div>

            <p className="text-gray-600 mb-8">
              Browse our communication practice scenarios by category or view
              all scenarios below.
            </p>

            {!skillFilter && (
              <div className="mb-12">
                <h2 className="text-xl font-semibold mb-6">Categories</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {skills.map((skill) => (
                    <Link
                      key={skill.id}
                      to={`/avatar/practice?skill=${skill.id}`}
                    >
                      <Card className="p-4 hover:bg-gray-50 cursor-pointer">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-blue-100">
                            <span className="text-2xl">
                              {skill.icon || "📝"}
                            </span>
                          </div>
                          <div>
                            <h3 className="font-medium">{skill.name}</h3>
                            <p className="text-sm text-gray-500">
                              {skill.scenario_count || "0"} scenarios
                            </p>
                          </div>
                        </div>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h2 className="text-xl font-semibold mb-6">
                {skillFilter && currentSkill
                  ? `${currentSkill.name} Scenarios`
                  : "All Scenarios"}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredScenarios.map((scenario) => (
                  <Card key={scenario.id} className="overflow-hidden">
                    <div className="aspect-video relative bg-gray-200">
                      <img
                        src="/images/scenarios/default-scenario.png"
                        alt={scenario.name}
                        className="object-cover"
                      />
                    </div>
                    <div className="p-4">
                      <h3 className="text-lg font-medium mb-2">
                        {scenario.name}
                      </h3>
                      <Badge className="mb-3">
                        {scenario.difficulty || "Beginner"}
                      </Badge>
                      <p className="text-gray-600 text-sm mb-4">
                        {scenario.description}
                      </p>
                      <Link
                        to={`/avatar/practice/avatar-select?scenarioId=${scenario.id}`}
                      >
                        <Button color="primary" className="w-full">
                          Start Practice
                        </Button>
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </ModernDashboardLayout>
  );
}
