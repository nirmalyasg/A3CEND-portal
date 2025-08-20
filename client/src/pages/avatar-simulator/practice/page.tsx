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
        <div className="min-h-screen bg-white">
          <div className="container mx-auto px-6 py-8 max-w-7xl">
            {/* Simplified Header */}
            <div className="mb-8">
              <Link
                to="/avatar/dashboard"
                className="inline-flex items-center text-blue-600 hover:text-blue-700 mb-4 font-medium"
              >
                ← Back to Dashboard
              </Link>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {skillFilter && currentSkill
                  ? `${currentSkill.name} Practice`
                  : "Practice Scenarios"}
              </h1>
              <p className="text-lg text-gray-600">
                {skillFilter && currentSkill
                  ? `Improve your ${currentSkill.name.toLowerCase()} skills with interactive scenarios`
                  : "Choose a scenario to practice your communication skills"}
              </p>
            </div>

            {/* Simplified Categories - Only show when no skill filter */}
            {!skillFilter && (
              <div className="mb-10">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">Choose a Category</h2>
                  <span className="text-sm text-gray-500">{skills.length} categories available</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {skills.map((skill) => (
                    <Link
                      key={skill.id}
                      to={`/avatar/practice?skill=${skill.id}`}
                      className="group"
                    >
                      <Card className="p-6 hover:shadow-lg transition-all duration-200 group-hover:-translate-y-1 border-2 hover:border-blue-200">
                        <div className="text-center">
                          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center">
                            <span className="text-3xl">
                              {skill.icon || "💼"}
                            </span>
                          </div>
                          <h3 className="font-semibold text-gray-900 mb-2">{skill.name}</h3>
                          <p className="text-sm text-gray-500">
                            {skill.scenario_count || "0"} scenarios
                          </p>
                        </div>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Simplified Scenarios Section */}
            <div>
              {filteredScenarios.length > 0 && (
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">
                    {skillFilter && currentSkill ? 'Available Scenarios' : 'All Scenarios'}
                  </h2>
                  <span className="text-sm text-gray-500">
                    {filteredScenarios.length} scenario{filteredScenarios.length !== 1 ? 's' : ''}
                  </span>
                </div>
              )}
              
              {filteredScenarios.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-gray-400 mb-4">
                    <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No scenarios available</h3>
                  <p className="text-gray-500">Check back later for new practice scenarios.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {filteredScenarios.map((scenario) => (
                    <Card key={scenario.id} className="group hover:shadow-xl transition-all duration-200 border-2 hover:border-blue-200">
                      <div className="aspect-[4/3] relative bg-gradient-to-br from-blue-50 to-blue-100 overflow-hidden">
                        <img
                          src="/images/scenarios/default-scenario.png"
                          alt={scenario.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                        <div className="absolute top-4 right-4">
                          <Badge variant="secondary" className="bg-white/90 text-gray-700">
                            {scenario.difficulty || "Beginner"}
                          </Badge>
                        </div>
                      </div>
                      <div className="p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-3 line-clamp-2">
                          {scenario.name}
                        </h3>
                        <p className="text-gray-600 text-sm mb-6 line-clamp-2">
                          {scenario.description}
                        </p>
                        <Link
                          to={`/avatar/practice/avatar-select?scenarioId=${scenario.id}`}
                          className="block"
                        >
                          <Button color="primary" size="lg" className="w-full font-semibold">
                            Start Practice →
                          </Button>
                        </Link>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </ModernDashboardLayout>
  );
}
